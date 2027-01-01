import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { posix } from 'node:path'
import test from 'node:test'
import ts from 'typescript'

function checkImports(file, code) {
  const owner = file.split('/')[1]
  for (const { fileName } of ts.preProcessFile(code, true, true).importedFiles) {
    const target = posix.normalize(posix.join(posix.dirname(file), fileName))
    const local = fileName.startsWith('.')
    const self = fileName === '@loykin/chartkit' || fileName.startsWith('@loykin/chartkit/')
    const reason = `Invalid dependency: ${file} → ${fileName}`
    if (file.startsWith('playground/')) {
      if (local) assert.ok(target.startsWith('playground/'), reason)
      if (self) assert.ok(['@loykin/chartkit', '@loykin/chartkit/styles'].includes(fileName), reason)
      continue
    }
    assert.ok(!self, reason)
    if (!local) continue
    assert.ok(target.startsWith('src/'), reason)
    if (file === 'src/index.ts') continue
    const dependency = target.split('/')[1]
    assert.ok(dependency === owner || dependency === 'core' || dependency === 'styles', reason)
  }
}

test('production imports respect library, chart and playground boundaries', () => {
  for (const dir of ['src', 'playground/src']) {
    for (const name of readdirSync(dir, { recursive: true })) {
      if (!/\.tsx?$/.test(name) || /__tests__|\.test\.tsx?$/.test(name)) continue
      const file = dir + '/' + name
      checkImports(file, readFileSync(file, 'utf8'))
    }
  }
})

test('reject reverse dependencies and private imports', () => {
  for (const [file, code] of [
    ['src/core/types.ts', "import type { Pie } from '../pie'"],
    ['src/pie/index.ts', "export * from '../bar'"],
    ['src/pie/index.ts', "import('../../playground/src/App')"],
    ['playground/src/App.tsx', "import '@loykin/chartkit/core'"],
  ]) assert.throws(() => checkImports(file, code), /Invalid dependency/)
})
