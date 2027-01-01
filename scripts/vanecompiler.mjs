#!/usr/bin/env node
import ts from 'typescript'
import path from 'node:path'
import process from 'node:process'

const args = process.argv.slice(2)
const command = args[0] || 'check'
const configArg = args.find((arg) => !arg.startsWith('-') && arg !== command)
const configPath = path.resolve(configArg || 'world/tsconfig.app.json')

if (!['check', 'build'].includes(command)) {
  console.error('Usage: node scripts/vanecompiler.mjs [check|build] [tsconfig path]')
  process.exit(2)
}

const read = ts.readConfigFile(configPath, ts.sys.readFile)
if (read.error) {
  console.error(ts.flattenDiagnosticMessageText(read.error.messageText, '\\n'))
  process.exit(2)
}
const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, path.dirname(configPath), {
  noEmit: true,
  incremental: false,
}, configPath)
const program = ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options })
const diagnostics = ts.getPreEmitDiagnostics(program)
if (diagnostics.length) {
  const host = {
    getCanonicalFileName: (name) => name,
    getCurrentDirectory: ts.sys.getCurrentDirectory,
    getNewLine: () => ts.sys.newLine,
  }
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, host))
  process.exit(1)
}
console.log(`Vanecompiler ${command}: ${parsed.fileNames.length} TypeScript source files checked; no diagnostics.`)
if (command === 'build') {
  console.log('This command validates the project TypeScript. Use the repository Vite build to emit deployable application assets.')
}
