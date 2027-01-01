import { specProblem, transpileForge, type LanguageSpec } from './languageForge'

export const VANECOMPILER_VERSION = '0.1.0'

export type VaneTarget = 'javascript' | 'typescript' | 'python' | 'go'
export type VaneCompileResult =
  | { ok: true; compiler: 'Vanecompiler'; version: string; target: VaneTarget; output: string; diagnostics: [] }
  | { ok: false; compiler: 'Vanecompiler'; version: string; target: VaneTarget; output: ''; diagnostics: string[] }

/**
 * Compile a GANTRY Language Forge program to a readable target-language source
 * preview. This is source translation, not native machine-code generation.
 * The existing parser validates syntax and the output is never executed here.
 */
export function compileVaneSource(source: string, language: LanguageSpec, target: VaneTarget = 'javascript'): VaneCompileResult {
  if (typeof source !== 'string' || source.length > 8000) {
    return { ok: false, compiler: 'Vanecompiler', version: VANECOMPILER_VERSION, target, output: '', diagnostics: ['Source must be text no longer than 8,000 characters.'] }
  }
  const invalidSpec = specProblem(language)
  if (invalidSpec) {
    return { ok: false, compiler: 'Vanecompiler', version: VANECOMPILER_VERSION, target, output: '', diagnostics: [invalidSpec] }
  }
  const result = transpileForge(source, language, target)
  if (!result.ok) {
    return { ok: false, compiler: 'Vanecompiler', version: VANECOMPILER_VERSION, target, output: '', diagnostics: [result.text] }
  }
  return { ok: true, compiler: 'Vanecompiler', version: VANECOMPILER_VERSION, target, output: result.text, diagnostics: [] }
}
