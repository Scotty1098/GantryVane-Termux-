import test from 'node:test'
import assert from 'node:assert/strict'
import { compileVaneSource } from '../world/src/lib/vanecompiler.ts'
import { defaultSpec } from '../world/src/lib/languageForge.ts'

test('Vanecompiler translates a valid Language Forge program to TypeScript', () => {
  const result = compileVaneSource('print "Hello GANTRY"', defaultSpec(), 'typescript')
  assert.equal(result.ok, true)
  if (result.ok) {
    assert.match(result.output, /console\\.log\\("Hello GANTRY"\\)/)
    assert.deepEqual(result.diagnostics, [])
  }
})

test('Vanecompiler returns diagnostics for invalid source', () => {
  const result = compileVaneSource('let =', defaultSpec(), 'javascript')
  assert.equal(result.ok, false)
  if (!result.ok) assert.ok(result.diagnostics.length > 0)
})

test('Vanecompiler rejects oversized source', () => {
  const result = compileVaneSource('x'.repeat(8001), defaultSpec())
  assert.equal(result.ok, false)
  if (!result.ok) assert.match(result.diagnostics[0], /8,000/)
})

test('Vanecompiler rejects invalid language specifications', () => {
  const spec = { ...defaultSpec(), extension: 'invalid' }
  const result = compileVaneSource('print 1', spec)
  assert.equal(result.ok, false)
})
