export type CTemplate = {
  id: string
  name: string
  kind: 'c' | 'cpp' | 'h' | 'cmake'
  script: string
}

export type CFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type CBuilderOptions = {
  extension: 'c' | 'cpp' | 'h' | 'cmake'
  safetyFlags: boolean
  headerGuard: boolean
}

export const CMAKE_STARTER = `cmake_minimum_required(VERSION 3.16)
project(gantryvane_sample LANGUAGES C CXX)

set(CMAKE_C_STANDARD 17)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(sample src/main.cpp)
target_compile_options(sample PRIVATE -Wall -Wextra -Wpedantic)
`

export const C_TEMPLATES: CTemplate[] = [
  {
    id: 'cli',
    name: 'Safe C CLI',
    kind: 'c',
    script: `#include <stdio.h>

int main(void) {
    char line[128];
    if (fgets(line, sizeof line, stdin) == NULL) {
        return 1;
    }
    char message[160];
    snprintf(message, sizeof message, "Read: %s", line);
    fputs(message, stdout);
    return 0;
}
`,
  },
  {
    id: 'raii',
    name: 'C++20 RAII class',
    kind: 'cpp',
    script: `#include <memory>
#include <string>

class SensorOwner {
public:
    explicit SensorOwner(std::string name) : name_(std::move(name)) {}
    const std::string& name() const { return name_; }

private:
    std::string name_;
};

int main() {
    auto sensor = std::make_unique<SensorOwner>("imu");
    return sensor ? 0 : 1;
}
`,
  },
  {
    id: 'pid',
    name: 'Sensor loop and PID',
    kind: 'cpp',
    script: `struct Pid {
    double kp;
    double ki;
    double kd;
    double integral;
    double previous;
};

double pidStep(Pid& pid, double error, double dt) {
    pid.integral += error * dt;
    const double derivative = (error - pid.previous) / dt;
    pid.previous = error;
    return pid.kp * error + pid.ki * pid.integral + pid.kd * derivative;
}
`,
  },
  {
    id: 'ev',
    name: 'EV pack telemetry',
    kind: 'h',
    script: `#pragma once

struct PackTelemetry {
    double voltage;
    double stateOfCharge;
    int cellCount;
};
`,
  },
  {
    id: 'gpio',
    name: 'GPIO state machine',
    kind: 'c',
    script: `typedef enum {
    GPIO_IDLE,
    GPIO_ACTIVE,
    GPIO_FAULT
} GpioState;

GpioState nextState(GpioState state, int pinHigh) {
    if (state == GPIO_FAULT) {
        return GPIO_FAULT;
    }
    return pinHigh ? GPIO_ACTIVE : GPIO_IDLE;
}
`,
  },
  {
    id: 'test',
    name: 'C++ unit-test snippet',
    kind: 'cpp',
    script: `#include <cassert>

int add(int left, int right) {
    return left + right;
}

int main() {
    assert(add(2, 3) == 5);
    return 0;
}
`,
  },
  {
    id: 'cmake',
    name: 'CMakeLists starter',
    kind: 'cmake',
    script: CMAKE_STARTER,
  },
]

export const C_CHEATSHEET = [
  { title: 'C11 / C17 core', body: 'Use fgets and snprintf for text, check return values, and keep buffer sizes explicit with sizeof.' },
  { title: 'C++20 RAII', body: 'Prefer std::unique_ptr, std::vector, std::array, and std::string so cleanup happens when the owner goes out of scope.' },
  { title: 'Embedded / RTOS', body: 'Keep interrupt handlers short, use a state machine for GPIO, and avoid blocking calls in tight control loops.' },
  { title: 'Robotics / ROS 2', body: 'ROS 2 nodes are usually C++ packages built with CMake. This tab only drafts sketches; it does not start a robot stack.' },
  { title: 'GCC / Clang / MSVC', body: 'Compile on your machine. Enable warnings, and treat warnings as errors once the draft is clean.' },
  { title: 'ASan / UBSan', body: 'AddressSanitizer and UndefinedBehaviorSanitizer catch memory and undefined-behavior bugs during local tests.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

export function checkCScript(script: string): CFinding[] {
  const findings: CFinding[] = []
  const rules: { id: string; severity: CFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'gets', severity: 'high', title: 'gets(', tip: 'gets cannot limit input length. Use fgets with an explicit buffer size.', pattern: /\bgets\s*\(/ },
    { id: 'strcpy', severity: 'high', title: 'strcpy(', tip: 'strcpy can overflow the destination. Use snprintf, or std::string in C++.', pattern: /\bstrcpy\s*\(/ },
    { id: 'strcat', severity: 'high', title: 'strcat(', tip: 'strcat can overflow the destination. Use snprintf, or append with std::string.', pattern: /\bstrcat\s*\(/ },
    { id: 'sprintf', severity: 'high', title: 'sprintf(', tip: 'sprintf does not take a destination size. Use snprintf.', pattern: /\bsprintf\s*\(/ },
    { id: 'vsprintf', severity: 'high', title: 'vsprintf(', tip: 'vsprintf does not take a destination size. Use vsnprintf.', pattern: /\bvsprintf\s*\(/ },
    { id: 'scanf', severity: 'high', title: 'scanf("%s', tip: 'scanf("%s") can overflow. Read a bounded field, or use fgets and parse the line.', pattern: /scanf\s*\(\s*"%s/ },
    { id: 'atoi', severity: 'medium', title: 'atoi(', tip: 'atoi does not report parse errors. Use strtol and check the end pointer.', pattern: /\batoi\s*\(/ },
    { id: 'system', severity: 'high', title: 'system(', tip: 'system runs a shell command. Prefer a direct library call, and never pass untrusted text to a shell.', pattern: /\bsystem\s*\(/ },
    { id: 'popen', severity: 'high', title: 'popen(', tip: 'popen starts a shell pipeline. Avoid it for untrusted input, and prefer a direct API.', pattern: /\bpopen\s*\(/ },
    { id: 'format', severity: 'high', title: 'printf with a variable format', tip: 'printf(user_var) is a format-string risk. Use printf("%s", user_var) or fputs.', pattern: /\bprintf\s*\(\s*[A-Za-z_][A-Za-z0-9_]*\s*\)/ },
    { id: 'secret', severity: 'high', title: 'Hardcoded secret', tip: 'Remove passwords, tokens, and keys from source. Load them from the environment on the machine that runs the program.', pattern: /(api[_-]?key|secret|password|token)\s*=\s*"[^"]{6,}"|AKIA[0-9A-Z]{16}/i },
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

  if (/\bmalloc\s*\(/.test(script) && !/\bfree\s*\(/.test(script)) {
    const index = script.search(/\bmalloc\s*\(/)
    findings.push({
      id: 'malloc',
      line: lineNumber(script, Math.max(0, index)),
      severity: 'medium',
      title: 'malloc without a cleanup reminder',
      tip: 'Every malloc needs a matching free, or use std::vector / std::unique_ptr in C++.',
    })
  }

  if (/\bnew\s+[A-Za-z_]/.test(script) && !/\bdelete\b/.test(script) && !/unique_ptr|shared_ptr|make_unique|make_shared/.test(script)) {
    const index = script.search(/\bnew\s+[A-Za-z_]/)
    findings.push({
      id: 'raw-new',
      line: lineNumber(script, Math.max(0, index)),
      severity: 'medium',
      title: 'Raw new without delete or a smart pointer',
      tip: 'Prefer std::make_unique or std::make_shared so the object is released automatically.',
    })
  }

  if (/\bdelete\b/.test(script) && !/\bnew\b/.test(script)) {
    const index = script.search(/\bdelete\b/)
    findings.push({
      id: 'raw-delete',
      line: lineNumber(script, Math.max(0, index)),
      severity: 'medium',
      title: 'Raw delete',
      tip: 'Pair ownership with std::unique_ptr instead of manual delete.',
    })
  }

  const uninit = script.match(/\b(?:int|char|double|float|void)\s*\*\s*[A-Za-z_][A-Za-z0-9_]*\s*;/)
  if (uninit && uninit.index !== undefined) {
    findings.push({
      id: 'uninit-ptr',
      line: lineNumber(script, uninit.index),
      severity: 'medium',
      title: 'Uninitialized pointer',
      tip: 'Initialize pointers to nullptr, or construct the object before use.',
    })
  }

  const magic = script.match(/[^A-Za-z0-9_](?:[2-9]|[1-9][0-9]+)[^A-Za-z0-9_]/)
  if (magic && magic.index !== undefined && !script.includes('constexpr') && !script.includes('#define')) {
    findings.push({
      id: 'magic',
      line: lineNumber(script, magic.index),
      severity: 'low',
      title: 'Magic number',
      tip: 'Give the number a named constant so the value has a clear meaning.',
    })
  }

  return findings
}

export function applyCBuilder(script: string, options: CBuilderOptions): string {
  let next = script.trimEnd() + '\n'
  if (options.safetyFlags && !next.includes('-fsanitize=address,undefined')) {
    next = `/* Compile with -Wall -Wextra -Wpedantic -fsanitize=address,undefined */\n${next}`
  }
  if (options.headerGuard && options.extension === 'h' && !next.includes('#pragma once') && !next.includes('#ifndef')) {
    next = `#pragma once\n\n${next}`
  }
  return next
}

export function downloadName(extension: CBuilderOptions['extension']): string {
  if (extension === 'cmake') return 'CMakeLists.txt'
  if (extension === 'h') return 'gantryvane-draft.h'
  if (extension === 'c') return 'gantryvane-draft.c'
  return 'gantryvane-draft.cpp'
}
