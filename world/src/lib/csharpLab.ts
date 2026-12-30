export type CsharpTemplate = {
  id: string
  name: string
  kind: 'cs' | 'csproj'
  script: string
}

export type CsharpFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type CsharpBuilderOptions = {
  project: boolean
  nullable: boolean
  throwIfNull: boolean
  xmlDoc: boolean
}

export const CSPROJ_STARTER = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
</Project>
`

export const CSHARP_TEMPLATES: CsharpTemplate[] = [
  {
    id: 'cli',
    name: 'C# 12 console CLI',
    kind: 'cs',
    script: `var path = args.Length > 0 ? args[0] : "sample.txt";
Console.WriteLine(path);
`,
  },
  {
    id: 'record',
    name: 'EV telemetry record',
    kind: 'cs',
    script: `public sealed record PackTelemetry(double Voltage, double StateOfCharge);
`,
  },
  {
    id: 'api',
    name: 'Minimal API sketch',
    kind: 'cs',
    script: `// Sketch only. This prototype does not start ASP.NET Core.
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/health", () => Results.Json(new { status = "ok" }));
app.Run();
`,
  },
  {
    id: 'async',
    name: 'Async task runner',
    kind: 'cs',
    script: `public static async Task<string> ReadSampleAsync(CancellationToken cancellationToken)
{
    await Task.Delay(1, cancellationToken);
    return "sample";
}
`,
  },
  {
    id: 'unity',
    name: 'Unity component sketch',
    kind: 'cs',
    script: `// Sketch for a later 3D or VR view. This prototype does not start Unity.
public class SampleSpinner
{
    public float DegreesPerSecond { get; set; } = 30f;

    public float NextAngle(float current, float deltaSeconds)
    {
        return current + DegreesPerSecond * deltaSeconds;
    }
}
`,
  },
  {
    id: 'xunit',
    name: 'xUnit starter',
    kind: 'cs',
    script: `using Xunit;

public class AddTests
{
    [Fact]
    public void AddsTwoNumbers()
    {
        Assert.Equal(5, 2 + 3);
    }
}
`,
  },
  {
    id: 'csproj',
    name: '.csproj starter',
    kind: 'csproj',
    script: CSPROJ_STARTER,
  },
]

export const CSHARP_CHEATSHEET = [
  { title: 'Records', body: 'A record is a concise immutable data model. Use it for telemetry and other value-like objects.' },
  { title: 'Pattern matching', body: 'switch expressions and property patterns narrow a value without a long if chain.' },
  { title: 'LINQ', body: 'LINQ filters and projects collections. Keep queries readable and check for empty results.' },
  { title: 'async/await', body: 'Return Task or Task<T>, pass CancellationToken, and avoid async void except for event handlers.' },
  { title: 'Nullable reference types', body: 'Enable nullable reference types and check for null before use.' },
  { title: 'Dependency injection', body: 'ASP.NET Core injects services through constructors. Keep lifetimes explicit.' },
  { title: 'ASP.NET Core', body: 'Minimal APIs and controllers belong on a backend. This prototype does not start a web host.' },
  { title: 'Unity, VR, and MAUI', body: 'Unity and MAUI sketches are for later local projects. This tab does not launch an engine or a device.' },
  { title: 'xUnit', body: 'Write facts with xUnit and run dotnet test on your machine.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkCsharpScript(script: string): CsharpFinding[] {
  const findings: CsharpFinding[] = []
  const rules: { id: string; severity: CsharpFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'binary', severity: 'high', title: 'BinaryFormatter', tip: 'BinaryFormatter is unsafe for untrusted data. Use System.Text.Json.', pattern: /\bBinaryFormatter\b/ },
    { id: 'process', severity: 'high', title: 'Process.Start with a shell string', tip: 'Do not pass one shell string to Process.Start. Start a specific program with separate arguments.', pattern: /Process\.Start\s*\(\s*"[^"]*(?:cmd|powershell|bash|sh)[^"]*"/i },
    { id: 'sql', severity: 'high', title: 'SqlCommand string interpolation', tip: 'Do not interpolate or concatenate SQL. Use parameterized queries.', pattern: /SqlCommand[\s\S]{0,120}(?:\$"|"\s*\+)|\$"[^"]*(?:SELECT|INSERT|UPDATE|DELETE)/i },
    { id: 'cert', severity: 'high', title: 'ServerCertificateCustomValidationCallback', tip: 'A custom certificate callback can disable TLS checks. Keep the default certificate validation.', pattern: /ServerCertificateCustomValidationCallback/ },
    { id: 'empty-catch', severity: 'medium', title: 'Empty catch block', tip: 'An empty catch hides failures. Log the error or return a clear failure.', pattern: /catch\s*(?:\([^)]*\))?\s*\{\s*\}/ },
    { id: 'eval', severity: 'high', title: 'eval or risky reflection', tip: 'Evaluating text or loading types from untrusted input can run unexpected code. Keep an allowlist of known operations.', pattern: /\beval\s*\(|Assembly\.Load\s*\(|Type\.GetType\s*\(/ },
    { id: 'async-void', severity: 'medium', title: 'async void', tip: 'async void hides failures. Return async Task unless this is an event handler.', pattern: /\basync\s+void\b/ },
    { id: 'secret', severity: 'high', title: 'Hardcoded secret or connection string', tip: 'Remove secrets and connection strings from source. Use user secrets or a KMS on the machine that runs the program.', pattern: /(password|pwd|secret|token|api[_-]?key)\s*=\s*"[^"]{6,}"|Server=.*Password=/i },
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

export function applyCsharpBuilder(script: string, options: CsharpBuilderOptions): string {
  if (options.project) return CSPROJ_STARTER
  let next = script.trimEnd() + '\n'
  if (options.xmlDoc && !next.includes('Sample C# drafted in GantryVane.')) {
    next = `/// <summary>\n/// Sample C# drafted in GantryVane.\n/// </summary>\n${next}`
  }
  if (options.nullable && !next.includes('#nullable enable')) {
    next = `#nullable enable\n${next}`
  }
  if (options.throwIfNull && !next.includes('ArgumentNullException.ThrowIfNull')) {
    next += `\n// Validate inputs with ArgumentNullException.ThrowIfNull(value).\n`
  }
  return next
}
