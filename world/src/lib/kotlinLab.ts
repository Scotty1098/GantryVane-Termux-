export type KotlinTemplate = {
  id: string
  name: string
  kind: 'kt' | 'gradle'
  script: string
}

export type KotlinFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type KotlinBuilderOptions = {
  packageHeader: boolean
  suspendMain: boolean
  coroutines: boolean
}

export const GRADLE_KTS_STARTER = `plugins {
    kotlin("jvm") version "2.0.21"
    application
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.9.0")
    testImplementation(kotlin("test"))
}

application {
    mainClass.set("MainKt")
}

tasks.test {
    useJUnitPlatform()
}
`

export const KOTLIN_TEMPLATES: KotlinTemplate[] = [
  {
    id: 'cli',
    name: 'Kotlin CLI',
    kind: 'kt',
    script: `fun main(args: Array<String>) {
    val path = args.firstOrNull() ?: "sample.txt"
    println(path)
}
`,
  },
  {
    id: 'compose',
    name: 'Jetpack Compose screen',
    kind: 'kt',
    script: `// Sketch only. This prototype does not start Android Studio or an emulator.
@Composable
fun TelemetryScreen(voltage: Double) {
    Column {
        Text(text = "Pack voltage")
        Text(text = voltage.toString())
    }
}
`,
  },
  {
    id: 'model',
    name: 'Telemetry data class',
    kind: 'kt',
    script: `data class PackTelemetry(
    val voltage: Double,
    val stateOfCharge: Double,
)

sealed interface PackState {
    data object Idle : PackState
    data class Reading(val sample: PackTelemetry) : PackState
}
`,
  },
  {
    id: 'coroutines',
    name: 'Coroutine worker',
    kind: 'kt',
    script: `import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

suspend fun readSample(): String = withContext(Dispatchers.IO) {
    delay(10)
    "sample"
}
`,
  },
  {
    id: 'ktor',
    name: 'Ktor route sketch',
    kind: 'kt',
    script: `// Sketch only. This prototype does not start a Ktor server.
fun sampleStatus(): String {
    return "ok"
}

// routing {
//     get("/health") {
//         call.respondText(sampleStatus())
//     }
// }
`,
  },
  {
    id: 'test',
    name: 'kotlin.test unit test',
    kind: 'kt',
    script: `import kotlin.test.Test
import kotlin.test.assertEquals

class RangeTest {
    @Test
    fun sampleSumIsFour() {
        assertEquals(4, 2 + 2)
    }
}
`,
  },
  {
    id: 'gradle',
    name: 'build.gradle.kts',
    kind: 'gradle',
    script: GRADLE_KTS_STARTER,
  },
]

export const KOTLIN_CHEATSHEET = [
  { title: 'val vs var', body: 'val is read-only after assignment. var can be reassigned. Prefer val unless the value must change.' },
  { title: 'Null safety', body: '?. calls a member only when the value is not null. ?: supplies a fallback. let runs a block with the non-null value.' },
  { title: 'data class', body: 'A data class generates equals, hashCode, toString, and copy for its properties. Use it for plain values.' },
  { title: 'sealed interface', body: 'A sealed interface lists a closed set of states. when can then handle every case.' },
  { title: 'Coroutines and Flow', body: 'suspend marks a function that can pause. Flow emits values over time. Prefer structured scopes over GlobalScope.' },
  { title: 'Jetpack Compose', body: '@Composable marks a UI function. This tab drafts the source. Android Studio builds and runs the app on your machine.' },
  { title: 'Gradle commands', body: 'On your machine, ./gradlew build compiles the project, ./gradlew test runs tests, and ./gradlew run starts a JVM application.' },
  { title: 'Defensive patterns', body: 'Avoid !!, keep secrets in the Android Keystore or EncryptedSharedPreferences, leave TLS checks on, and use parameterized SQL.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkKotlinScript(script: string): KotlinFinding[] {
  const findings: KotlinFinding[] = []
  const rules: { id: string; severity: KotlinFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'bang', severity: 'medium', title: 'Non-null assertion !!', tip: '!! throws if the value is null. Use ?., ?:, or a local val check instead.', pattern: /!!/ },
    { id: 'exec', severity: 'high', title: 'Process launch with string interpolation', tip: 'Do not pass an interpolated shell string to Runtime.exec or ProcessBuilder. Start a specific program with separate arguments.', pattern: /(?:Runtime\.getRuntime\(\)\.exec|ProcessBuilder)\s*\([^)]*\$/ },
    { id: 'sql', severity: 'high', title: 'SQL string interpolation or concatenation', tip: 'Do not interpolate or concatenate SQL. Use a prepared statement and bound parameters.', pattern: /"(?:SELECT|INSERT|UPDATE|DELETE)[^"]*(?:\$|\+)/i },
    { id: 'prefs', severity: 'high', title: 'Secret stored in SharedPreferences', tip: 'SharedPreferences is not a secret store. Keep tokens in the Android Keystore or EncryptedSharedPreferences.', pattern: /SharedPreferences[\s\S]{0,140}(?:token|password|secret|apiKey|api_key)/i },
    { id: 'tls', severity: 'high', title: 'Disabled TLS TrustManager or HostnameVerifier', tip: 'Do not accept every certificate or hostname. Keep the platform TLS checks.', pattern: /(?:TrustManager|HostnameVerifier)[\s\S]{0,180}(?:->\s*true|=\s*true|return true)/ },
    { id: 'deser', severity: 'high', title: 'ObjectInputStream deserialization', tip: 'Deserializing untrusted data with ObjectInputStream is unsafe. Use JSON or another data-only format.', pattern: /ObjectInputStream|readObject\s*\(/ },
    { id: 'global', severity: 'medium', title: 'GlobalScope.launch', tip: 'GlobalScope can leak work after the screen is gone. Launch from a structured scope tied to the lifecycle.', pattern: /GlobalScope\.launch/ },
    { id: 'catch', severity: 'medium', title: 'Empty catch block', tip: 'An empty catch hides failures. Log a safe message or rethrow after cleanup.', pattern: /catch\s*\([^)]*\)\s*\{[\s\n]*\}/ },
    { id: 'secret', severity: 'high', title: 'Hardcoded API key or password', tip: 'Remove keys and passwords from the draft. Load secrets from the Keystore or a local environment the app does not print.', pattern: /(?:api[_-]?key|password|secret|token)\s*=\s*"[^"]{8,}"/i },
  ]

  for (const rule of rules) {
    const match = rule.pattern.exec(script)
    if (!match || match.index === undefined) continue
    findings.push({
      id: rule.id,
      line: lineNumber(script, match.index),
      severity: rule.severity,
      title: rule.title,
      tip: rule.tip,
    })
  }
  return findings
}

export function applyKotlinBuilder(script: string, options: KotlinBuilderOptions): string {
  if (script.includes('plugins {') && script.includes('kotlin(')) {
    return script.trimEnd() + '\n'
  }

  let next = script.trimEnd() + '\n'
  if (options.packageHeader && !/^\s*package\s+/m.test(next)) {
    next = `package gantryvane.sample\n\n${next}`
  }
  if (options.coroutines) {
    const imports = [
      'import kotlinx.coroutines.Dispatchers',
      'import kotlinx.coroutines.delay',
      'import kotlinx.coroutines.withContext',
    ]
    const missing = imports.filter((line) => !next.includes(line))
    if (missing.length) {
      const packageMatch = next.match(/^package\s+[^\n]+\n+/)
      if (packageMatch) next = `${packageMatch[0]}${missing.join('\n')}\n${next.slice(packageMatch[0].length)}`
      else next = `${missing.join('\n')}\n${next}`
    }
  }
  if (options.suspendMain) {
    if (/\bfun main\s*\(/.test(next) && !/\bsuspend fun main\s*\(/.test(next)) {
      next = next.replace(/\bfun main\s*\(/, 'suspend fun main(')
    } else if (!/\bfun main\s*\(/.test(next)) {
      next = `${next.trimEnd()}\n\nsuspend fun main() {\n    println("sample")\n}\n`
    }
  }
  return next
}
