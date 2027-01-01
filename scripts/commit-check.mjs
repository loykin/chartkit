import { reviewGuides } from './review-guides.mjs'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { tmpdir } from 'node:os'

const checklist = '.working/commit-checklist.md'
const report = '.working/verification.json'
function requiredFields() {
  const changed = (...filters) => git('diff', '--cached', '--no-renames', '--name-only', '-z', ...filters).split('\0').filter(Boolean)
  return reviewGuides(changed(), path => git('show', ':' + path), changed('--diff-filter=A'))
}
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const read = path => readFileSync(path, 'utf8')
const snapshot = () => {
  const head = git('rev-parse', '--revs-only', 'HEAD') || 'unborn'
  return `baseCommit: ${head}\nstagedTree: ${git('write-tree')}`
}

function prepare(identity) {
  if (existsSync(checklist) && process.argv[3] !== '--replace') {
    throw Error(`Review ${checklist} or use prepare --replace to discard it.`)
  }
  rmSync(report, { force: true })
  writeFileSync(checklist, [identity, '', ...requiredFields().map(field => `- ${field}:`), ''].join('\n'))
  console.log(`Fill in ${checklist} with evidence for the staged diff.`)
}

function evidence(identity) {
  if (!existsSync(checklist)) throw Error(`Missing ${checklist}. Run node scripts/commit-check.mjs prepare`)
  const content = read(checklist).replaceAll('\r\n', '\n')
  if (!content.startsWith(identity + '\n')) {
    throw Error('HEAD or staged tree changed. Review the diff and run node scripts/commit-check.mjs prepare --replace')
  }
  const answers = new Set()
  for (const field of requiredFields()) {
    const prefix = `- ${field}:`
    const lines = content.split('\n').filter(line => line.startsWith(prefix))
    const value = lines[0]?.slice(prefix.length).trim() ?? ''
    const detail = value.replace(/^n\/?a\b[\s:-]*/i, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
    if (lines.length !== 1 || detail.length < 10 || answers.has(detail)) {
      throw Error(`Provide specific, distinct evidence for "${field}" in ${checklist}`)
    }
    answers.add(detail)
  }
}

function checkDocs(root) {
  const files = readdirSync(resolve(root, 'docs'), { recursive: true }).filter(f => f.endsWith('.md'))
  for (const file of ['AGENTS.md', ...files.map(f => 'docs/' + f)]) {
    const path = resolve(root, file)
    const text = read(path)
    if (/\p{Script=Hangul}/u.test(text)) throw Error(`Use English in ${file}`)
    for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^\w+:/.test(link)) continue
      const [name, anchor] = link.split('#')
      const target = name ? resolve(dirname(path), name) : path
      if (existsSync(target)) {
        if (!anchor) continue
        const body = read(target)
        if (body.includes(`id="${anchor}"`) || body.toLowerCase().includes('# ' + anchor.replaceAll('-', ' '))) continue
        if (/^L\d+$/.test(anchor) && Number(anchor.slice(1)) <= body.trimEnd().split('\n').length) continue
      }
      throw Error(`Broken link in ${file}: ${link}`)
    }
  }
}

function verify(identity) {
  rmSync(report, { force: true })
  evidence(identity)
  if (git('ls-files', '--', '.working')) throw Error('Unstage local .working files.')
  const cwd = mkdtempSync(resolve(tmpdir(), 'chartkit-check-'))
  const result = { identity, passed: [] }
  try {
    result.pending = 'staged diff'
    execFileSync('git', ['diff', '--cached', '--check'], { stdio: 'inherit' })
    git('checkout-index', '--all', '--prefix=' + cwd + '/')
    result.passed.push(result.pending)
    result.pending = 'internal documentation'
    checkDocs(cwd)
    result.passed.push(result.pending)
    const env = { ...process.env }
    for (const key of git('rev-parse', '--local-env-vars').split('\n')) delete env[key]
    // A translated Node can load x64 bindings after native pnpm installed arm64 packages.
    if (process.platform === 'darwin' && process.arch === 'x64') {
      const bin = dirname(execFileSync('which', ['pnpm'], { encoding: 'utf8' }).trim())
      if (existsSync(resolve(bin, 'node'))) env.PATH = `${bin}:${env.PATH}`
    }
    for (const command of [
      'pnpm install --frozen-lockfile --prefer-offline',
      'node --test scripts/boundaries.test.mjs scripts/commit-check.test.mjs',
      'pnpm test',
      'pnpm build',
      'pnpm --dir playground exec tsc --noEmit',
      'pnpm --dir playground run build',
    ]) {
      result.pending = command
      console.log(result.pending)
      const [program, ...args] = command.split(' ')
      execFileSync(program, args, { cwd, env, stdio: 'inherit' })
      result.passed.push(result.pending)
    }
    result.pending = 'final snapshot'
    if (snapshot() !== identity) throw Error('HEAD or staged tree changed during verification.')
    evidence(identity)
    delete result.pending
  } finally {
    rmSync(cwd, { recursive: true, force: true })
    writeFileSync(report, JSON.stringify(result, null, 2) + '\n')
  }
}

try {
  mkdirSync('.working', { recursive: true })
  if (process.argv[2] === 'guides') {
    const paths = process.argv.slice(3)
    if (!paths.length) throw Error('Pass planned file paths relative to the repository root.')
    console.log(reviewGuides(paths, read).join('\n'))
  } else if (process.argv[2] === 'prepare') prepare(snapshot())
  else if (process.argv[2] === 'verify') verify(snapshot())
  else throw Error('Use guides, prepare or verify.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
