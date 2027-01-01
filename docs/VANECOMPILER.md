# Vanecompiler

Vanecompiler is the planned shared compiler foundation for GANTRY. It has two distinct responsibilities:

1. **GANTRY codebase toolchain:** `scripts/vanecompiler.mjs` uses the repository's pinned TypeScript compiler API to type-check a selected GANTRY TypeScript project. It does not replace Vite or claim to emit native executables. The normal Vite build remains responsible for application bundling.
2. **Vane language compiler:** `world/src/lib/vanecompiler.ts` compiles programs authored in Language Forge's custom language into readable JavaScript, TypeScript, Python, or Go source previews. It uses the existing parser/transpiler, returns structured diagnostics, and never executes generated code.

## Commands

```sh
npm run vane:check
npm run vane:check -- world/tsconfig.app.json
npm run vane:build
```

The custom-language API can be imported from `world/src/lib/vanecompiler.ts`:

```ts
import { compileVaneSource } from './lib/vanecompiler'
import { defaultSpec } from './lib/languageForge'

const result = compileVaneSource('print "Hello GANTRY"', defaultSpec(), 'typescript')
if (result.ok) console.log(result.output)
else console.error(result.diagnostics)
```

## Safety and current scope

- Project checking is static TypeScript analysis. Use the repository Vite build for deployable web assets.
- Custom-language output is source text only; Vanecompiler does not eval, execute shell commands, or run generated programs.
- No native x86/ARM binaries, firmware, device control, or production deployment are generated.
- The existing Language Forge parser has its own source-size and execution-step limits. Vanecompiler does not broaden those limits.
- This is an initial compiler foundation, not yet a self-hosting compiler or a replacement for the TypeScript/JavaScript ecosystem.
