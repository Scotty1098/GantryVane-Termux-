export type JavaTemplate = {
  id: string
  name: string
  kind: 'java' | 'pom'
  script: string
}

export type JavaFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type JavaBuilderOptions = {
  pom: boolean
  packageLine: boolean
  requireNonNull: boolean
  javadoc: boolean
}

export const POM_STARTER = `<?xml version="1.0" encoding="UTF-8"?>
<project>
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example</groupId>
  <artifactId>gantryvane-sample</artifactId>
  <version>0.1.0</version>
  <properties>
    <maven.compiler.release>21</maven.compiler.release>
  </properties>
</project>
`

export const JAVA_TEMPLATES: JavaTemplate[] = [
  {
    id: 'cli',
    name: 'Java 21 CLI',
    kind: 'java',
    script: `public final class SampleCli {
    public static void main(String[] args) {
        String path = args.length > 0 ? args[0] : "sample.txt";
        System.out.println(path);
    }
}
`,
  },
  {
    id: 'record',
    name: 'EV telemetry record',
    kind: 'java',
    script: `public record PackTelemetry(double voltage, double stateOfCharge) {
    public PackTelemetry {
        if (voltage <= 0 || stateOfCharge < 0 || stateOfCharge > 1) {
            throw new IllegalArgumentException("telemetry values are out of range");
        }
    }
}
`,
  },
  {
    id: 'spring',
    name: 'Spring Boot sketch',
    kind: 'java',
    script: `// Sketch only. This prototype does not start Spring Boot.
public class HealthController {
    public String health() {
        return "{\\"status\\":\\"ok\\"}";
    }
}
`,
  },
  {
    id: 'threads',
    name: 'Virtual thread runner',
    kind: 'java',
    script: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class TaskRunner {
    public static void main(String[] args) throws Exception {
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            executor.submit(() -> System.out.println("sample task")).get();
        }
    }
}
`,
  },
  {
    id: 'robot',
    name: 'Sealed state machine',
    kind: 'java',
    script: `public sealed interface RobotState permits Idle, Active, Fault {}
record Idle() implements RobotState {}
record Active() implements RobotState {}
record Fault(String reason) implements RobotState {}

final class RobotStates {
    static String describe(RobotState state) {
        return switch (state) {
            case Idle idle -> "idle";
            case Active active -> "active";
            case Fault fault -> fault.reason();
        };
    }
}
`,
  },
  {
    id: 'junit',
    name: 'JUnit 5 starter',
    kind: 'java',
    script: `import static org.junit.jupiter.api.Assertions.assertEquals;
import org.junit.jupiter.api.Test;

class AddTest {
    @Test
    void addsTwoNumbers() {
        assertEquals(5, 2 + 3);
    }
}
`,
  },
  {
    id: 'pom',
    name: 'Maven pom.xml',
    kind: 'pom',
    script: POM_STARTER,
  },
]

export const JAVA_CHEATSHEET = [
  { title: 'Java 21 LTS', body: 'Records, sealed types, pattern matching, and virtual threads are available on Java 21. This tab drafts source only.' },
  { title: 'OOP and generics', body: 'Classes and interfaces model behavior. Generics keep collections typed without raw casts.' },
  { title: 'Optional and Streams', body: 'Optional expresses a missing value. Streams transform collections. Check results instead of ignoring them.' },
  { title: 'Collections', body: 'Prefer List, Map, and Set interfaces. Do not share a mutable collection across threads without a plan.' },
  { title: 'Maven and Gradle', body: 'Build on your machine with Maven or Gradle. This browser does not run javac, Maven, or Gradle.' },
  { title: 'Spring Boot', body: 'Spring Boot sketches belong on a backend. This prototype does not start a server.' },
  { title: 'Android and Kotlin', body: 'Android apps often use Kotlin. A Java draft here is not an Android project and does not include device access.' },
  { title: 'JUnit 5', body: 'Write tests with JUnit 5 and run them locally. Review failures before changing production code.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkJavaScript(script: string): JavaFinding[] {
  const findings: JavaFinding[] = []
  const rules: { id: string; severity: JavaFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'exec', severity: 'high', title: 'Runtime.getRuntime().exec', tip: 'exec can start a shell command. Prefer a direct library call, and never pass untrusted text to a process.', pattern: /Runtime\.getRuntime\(\)\.exec/ },
    { id: 'process', severity: 'high', title: 'ProcessBuilder with a shell string', tip: 'Do not pass one shell string to ProcessBuilder. Use separate arguments for a specific program.', pattern: /new\s+ProcessBuilder\s*\(\s*"[^"]*(?:sh|bash|cmd)[^"]*"/ },
    { id: 'deser', severity: 'high', title: 'ObjectInputStream.readObject', tip: 'Java deserialization of untrusted data is unsafe. Use JSON or another data-only format.', pattern: /ObjectInputStream|readObject\s*\(/ },
    { id: 'sql', severity: 'high', title: 'SQL string concatenation', tip: 'Do not build SQL with string concatenation. Use PreparedStatement and bound parameters.', pattern: /Statement[\s\S]{0,80}(?:execute|executeQuery)\s*\([^)]*\+|"(?:SELECT|INSERT|UPDATE|DELETE)[^"]*"\s*\+/i },
    { id: 'trust', severity: 'high', title: 'TrustAll or disabled SSL checks', tip: 'Do not trust every certificate. Keep normal TLS verification.', pattern: /TrustAll|setDefaultHostnameVerifier|InsecureSkipVerify/ },
    { id: 'empty-catch', severity: 'medium', title: 'Empty catch block', tip: 'An empty catch hides failures. Log the error or return a clear failure.', pattern: /catch\s*\(\s*Exception\s+\w+\s*\)\s*\{\s*\}/ },
    { id: 'stdout-secret', severity: 'high', title: 'System.out of a secret', tip: 'Do not print passwords or tokens. Log a redacted status instead.', pattern: /System\.out\.print(?:ln)?\s*\([^)]*(?:password|secret|token)/i },
    { id: 'secret', severity: 'high', title: 'Hardcoded password or token', tip: 'Remove secrets from source. Load them from the environment or a secret store on the machine that runs the program.', pattern: /(password|token|apiKey|secret)\s*=\s*"[^"]{6,}"/i },
    { id: 'string-eq', severity: 'medium', title: 'String comparison with ==', tip: '== compares references. Use equals() for string content.', pattern: /"[^"]*"\s*==|==\s*"[^"]*"/ },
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

export function applyJavaBuilder(script: string, options: JavaBuilderOptions): string {
  if (options.pom) return POM_STARTER
  let next = script.trimEnd() + '\n'
  if (options.javadoc && !next.includes('Sample Java drafted in GantryVane.')) {
    next = `/**\n * Sample Java drafted in GantryVane.\n */\n${next}`
  }
  if (options.packageLine && !next.includes('package ')) {
    next = `package com.example.sample;\n\n${next}`
  }
  if (options.requireNonNull && !next.includes('Objects.requireNonNull')) {
    next += `\n// Validate inputs with Objects.requireNonNull(value, "value").\n`
  }
  return next
}
