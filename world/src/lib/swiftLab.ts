export type SwiftTemplate = {
  id: string
  name: string
  kind: 'swift' | 'package'
  script: string
}

export type SwiftFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type SwiftBuilderOptions = {
  strictConcurrency: boolean
  foundation: boolean
  wrapMain: boolean
  wrapDoCatch: boolean
}

export const PACKAGE_SWIFT_STARTER = `// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "GantryVaneSample",
    platforms: [.macOS(.v14), .iOS(.v17)],
    products: [
        .executable(name: "GantryVaneSample", targets: ["GantryVaneSample"]),
    ],
    targets: [
        .executableTarget(name: "GantryVaneSample"),
    ]
)
`

export const SWIFT_TEMPLATES: SwiftTemplate[] = [
  {
    id: 'cli',
    name: 'Swift CLI',
    kind: 'swift',
    script: `import Foundation

@main
struct SampleCli {
    static func main() {
        let path = CommandLine.arguments.dropFirst().first ?? "sample.txt"
        print(path)
    }
}
`,
  },
  {
    id: 'swiftui',
    name: 'SwiftUI starter',
    kind: 'swift',
    script: `import SwiftUI

// Sketch for iOS, iPadOS, and macOS. This prototype does not launch Xcode or a simulator.
struct TelemetryView: View {
    @State private var voltage = 0.0

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Pack voltage")
            Text(voltage, format: .number.precision(.fractionLength(1)))
        }
        .padding()
    }
}
`,
  },
  {
    id: 'codable',
    name: 'Codable telemetry actor',
    kind: 'swift',
    script: `import Foundation

struct PackTelemetry: Codable, Sendable {
    let voltage: Double
    let stateOfCharge: Double
}

actor TelemetryStore {
    private var latest: PackTelemetry?

    func update(_ sample: PackTelemetry) {
        latest = sample
    }

    func current() -> PackTelemetry? {
        latest
    }
}
`,
  },
  {
    id: 'fetch',
    name: 'Safe URLSession fetch',
    kind: 'swift',
    script: `import Foundation

func fetchStatus(from url: URL) async throws -> Int {
    let (_, response) = try await URLSession.shared.data(from: url)
    guard let http = response as? HTTPURLResponse else {
        throw URLError(.badServerResponse)
    }
    guard (200..<300).contains(http.statusCode) else {
        throw URLError(.badServerResponse)
    }
    return http.statusCode
}
`,
  },
  {
    id: 'spatial',
    name: 'Spatial scene sketch',
    kind: 'swift',
    script: `import RealityKit

// Concept sketch for visionOS and RealityKit. This prototype does not open a headset or render a scene.
struct PackMarker {
    let name = "sample-pack"
    let position = SIMD3<Float>(0, 1.2, -1.5)
}
`,
  },
  {
    id: 'test',
    name: 'Swift Testing and XCTest',
    kind: 'swift',
    script: `import Testing
import XCTest

@Test func sampleSumIsFour() {
    #expect(2 + 2 == 4)
}

final class RangeTests: XCTestCase {
    func testSampleSumIsFour() {
        XCTAssertEqual(2 + 2, 4)
    }
}
`,
  },
  {
    id: 'package',
    name: 'Package.swift',
    kind: 'package',
    script: PACKAGE_SWIFT_STARTER,
  },
]

export const SWIFT_CHEATSHEET = [
  { title: 'Optionals and guard let', body: 'An optional may be nil. Use guard let or if let to unwrap it, and return early when a required value is missing.' },
  { title: 'struct vs class', body: 'A struct is a value type copied on assignment. A class is a reference type. Prefer structs for plain data.' },
  { title: 'actor and async/await', body: 'An actor isolates mutable state. async marks a function that can suspend. await waits for that work without blocking the thread.' },
  { title: 'Codable', body: 'Codable lets a type encode and decode JSON or another format. Keep decoded values validated before use.' },
  { title: 'Protocols', body: 'A protocol names required methods and properties. Types adopt the protocol and can be used through that shared interface.' },
  { title: 'SwiftUI state', body: '@State holds view-local values. @Observable marks a model whose changes refresh the view. This tab drafts the source only.' },
  { title: 'SPM commands', body: 'On your machine, swift build compiles a package, swift test runs tests, and swift run starts an executable. Xcode can open Package.swift.' },
  { title: 'Defensive patterns', body: 'Avoid force unwraps, keep secrets in the Keychain, leave TLS validation on, and pass process arguments as separate values.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkSwiftScript(script: string): SwiftFinding[] {
  const findings: SwiftFinding[] = []
  const rules: { id: string; severity: SwiftFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'force', severity: 'medium', title: 'Force unwrap, as!, or try!', tip: 'Force unwraps crash when the value is missing. Use guard let, if let, as?, or try with do/catch.', pattern: /\btry!|\bas!|[A-Za-z0-9_)\]]!(?!=)/ },
    { id: 'unsafe', severity: 'high', title: 'Unsafe pointer or bit cast', tip: 'UnsafePointer, UnsafeRawPointer, and unsafeBitCast bypass Swift safety. Prefer typed APIs and bounds checks.', pattern: /\b(?:UnsafePointer|UnsafeMutablePointer|UnsafeRawPointer|UnsafeMutableRawPointer|unsafeBitCast)\b/ },
    { id: 'defaults', severity: 'high', title: 'Secret stored in UserDefaults', tip: 'UserDefaults is not a secret store. Keep tokens and passwords in Keychain Services.', pattern: /UserDefaults[\s\S]{0,120}(?:token|password|secret|apiKey|api_key)/i },
    { id: 'tls', severity: 'high', title: 'Disabled TLS or certificate validation', tip: 'Do not accept every server trust challenge. Keep the default URLSession certificate validation.', pattern: /(?:URLAuthenticationChallenge[\s\S]{0,220}\.useCredential|allowsArbitraryLoads|serverTrust[\s\S]{0,80}return true)/i },
    { id: 'process', severity: 'high', title: 'Process shell string interpolation', tip: 'Do not build a shell command with string interpolation. Start a specific executable and pass arguments separately.', pattern: /Process\s*\([\s\S]{0,160}\\\(|executableURL[\s\S]{0,80}(?:\/bin\/(?:ba)?sh|cmd\.exe)/ },
    { id: 'sql', severity: 'high', title: 'SQL string interpolation', tip: 'Do not interpolate values into SQL. Use bound parameters.', pattern: /"(?:SELECT|INSERT|UPDATE|DELETE)[^"]*\\\(/i },
    { id: 'catch', severity: 'medium', title: 'Empty catch block', tip: 'An empty catch hides failures. Log a safe message or rethrow after cleanup.', pattern: /catch\s*(?:\w+\s*)?\{[\s\n]*\}/ },
    { id: 'secret', severity: 'high', title: 'Hardcoded API key or password', tip: 'Remove keys and passwords from the draft. Load secrets from the Keychain or a local environment the app does not print.', pattern: /(?:api[_-]?key|password|secret|token)\s*=\s*"[^"]{8,}"/i },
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

function splitImports(script: string): { head: string; body: string } {
  const lines = script.replace(/\r\n/g, '\n').split('\n')
  let index = 0
  while (index < lines.length) {
    const line = lines[index].trim()
    if (line === '' || line.startsWith('//') || line.startsWith('import ')) {
      index += 1
      continue
    }
    break
  }
  return { head: lines.slice(0, index).join('\n'), body: lines.slice(index).join('\n').trimEnd() }
}

export function applySwiftBuilder(script: string, options: SwiftBuilderOptions): string {
  if (script.includes('swift-tools-version') || script.includes('PackageDescription')) {
    let manifest = script.trimEnd() + '\n'
    if (options.strictConcurrency && !manifest.includes('Swift 6')) {
      manifest = `// Swift 6: enable strict concurrency checking.\n${manifest}`
    }
    return manifest
  }

  let next = script.trimEnd() + '\n'
  if (options.strictConcurrency && !next.includes('Swift 6')) {
    next = `// Swift 6: enable strict concurrency checking.\n${next}`
  }
  if (options.foundation && !next.includes('import Foundation')) {
    next = `import Foundation\n${next}`
  }
  const hasTypeDecl = /\b(?:struct|class|enum|actor|protocol)\b/.test(next) || next.includes('@main')
  if (options.wrapDoCatch && !hasTypeDecl && !/\bdo\s*\{/.test(next)) {
    const parts = splitImports(next)
    const body = parts.body || 'print("sample")'
    next = `${parts.head ? `${parts.head}\n\n` : ''}do {\n${body}\n} catch {\n    print("Draft failed.")\n}\n`
  }
  if (options.wrapMain && !hasTypeDecl && !next.includes('@main')) {
    const parts = splitImports(next)
    const body = (parts.body || 'print("sample")').split('\n').map((line) => (line ? `        ${line}` : '')).join('\n')
    next = `${parts.head ? `${parts.head}\n\n` : ''}@main\nstruct GantryVaneDraft {\n    static func main() {\n${body}\n    }\n}\n`
  }
  return next
}
