import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

test('Git enforces references for the staged paths and sections', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'chartkit-review-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const env = { ...process.env }
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key]
  const git = (...args) => execFileSync('git', args, { cwd, env })
  const run = (...args) => spawnSync(process.execPath, ['scripts/commit-check.mjs', ...args], { cwd, env, encoding: 'utf8' })
  const checklist = join(cwd, '.working/commit-checklist.md')
  const prepare = () => {
    const result = run('prepare', '--replace')
    assert.equal(result.status, 0, result.stderr)
    return readFileSync(checklist, 'utf8')
  }
  for (const path of ['docs', 'src', 'scripts', 'AGENTS.md', '.gitignore']) cpSync(path, join(cwd, path), { recursive: true })
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'baseline')
  const stage = path => {
    appendFileSync(join(cwd, path), '\n// review fixture\n')
    git('add', path)
  }
  stage('docs/README.md')
  const docs = prepare()
  assert.match(docs, /review.md#Completion criteria/)
  assert.doesNotMatch(docs, /architecture\/rendering/)
  stage('src/core/hooks/useChart.ts')
  assert.match(run('verify').stderr, /staged tree changed/)
  const core = prepare()
  assert.match(core, /components.md#Shared modules/)
  assert.match(core, /rendering.md#uPlot instances/)
  assert.match(core, /failures\/rendering.md#R01\./)
  stage('src/pie/components/PieCanvas.tsx')
  stage('src/bar/utils/barLayout.ts')
  const mixed = prepare()
  assert.match(mixed, /interaction.md#I02\./)
  assert.match(mixed, /0001-bar-geometry.md#Alternatives and decision/)
  const filled = mixed.replace(/^- .*:$/gm, line => line + ' Verified behavior for ' + line)
  writeFileSync(checklist, filled.replace('components.md#Shared modules', 'components.md#Invented'))
  assert.match(run('verify').stderr, /components.md#Shared modules/)
  const path = 'docs/architecture/components.md'
  writeFileSync(join(cwd, path), readFileSync(join(cwd, path), 'utf8').replace('## Shared modules', '## Other'))
  assert.equal(prepare(), mixed)
  git('add', path)
  assert.match(run('prepare', '--replace').stderr, /components.md#Shared modules/)
})
