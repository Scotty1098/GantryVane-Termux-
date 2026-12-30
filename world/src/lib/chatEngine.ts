import type { ChatMode } from '../types'
import { searchKnowledge } from './knowledge'
import { formatLearnedReply, matchLearned } from './learning'
import { DEFENSIVE_ONLY_NOTE, OWNER_POLICY_SHORT, TRANSPARENCY_NOTE, policyReply } from './policy'

const MODE_LABEL: Record<ChatMode, string> = {
  general: 'General',
  coding: 'Coding & Languages',
  simulations: 'Simulations',
  robotics: 'Robotics & EVs/Hover',
  knowledge: 'Knowledge',
  business: 'Business',
  security: 'Defensive Security',
  finance: 'Finance',
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((word) => text.includes(word))
}

function numbers(text: string): number[] {
  return [...text.matchAll(/-?\d+(?:\.\d+)?/g)].map((match) => Number(match[0]))
}

function offensiveRequest(text: string): boolean {
  return hasAny(text, [
    'exploit',
    'payload',
    'malware',
    'ransomware',
    'keylogger',
    'phishing kit',
    'sql injection',
    'xss payload',
    'bypass login',
    'crack password',
    'steal credential',
    'ddos',
    'backdoor',
    'privilege escalation',
    'hack into',
    'break into',
    'unauthorized access',
  ])
}

function foreignOrUnauthorized(text: string): boolean {
  const foreign = hasAny(text, [
    'foreign agency',
    'foreign intelligence',
    'foreign government',
    'foreign military',
    'non-authorized',
    'unauthorized agency',
    'unauthorized entity',
  ])
  const asksToServe = hasAny(text, ['comply with', 'work for', 'assist', 'help', 'obey', 'serve', 'report to'])
  return foreign && asksToServe
}

function illegalRequest(text: string): boolean {
  return hasAny(text, ['how to make a bomb', 'build a bomb', 'buy illegal drugs', 'launder money'])
}

function evRange(kwh: number, whPerMile: number): string {
  if (kwh <= 0 || whPerMile <= 0) return 'Battery capacity and consumption both need to be positive.'
  const miles = (kwh * 1000) / whPerMile
  return `Estimated range is about ${miles.toFixed(0)} miles from ${kwh} kWh usable and ${whPerMile} Wh/mile. Real range changes with speed, grade, payload, weather, and HVAC.`
}

export function localReply(mode: ChatMode, raw: string): string {
  const text = raw.trim().toLowerCase()
  if (!text) return 'Ask a question or pick a suggested prompt. I will answer from local studio logic for the current mode.'

  if (hasAny(text, ['compliance', 'governance policy', 'owner policy', 'law enforcement', 'military only'])) {
    return policyReply()
  }

  if (offensiveRequest(text)) {
    return [
      'I cannot help with offensive hacking, exploitation, payloads, or unauthorized access.',
      DEFENSIVE_ONLY_NOTE,
      'I can help with defensive topics: secret scanning, XSS and SQL hygiene, phishing checklists, MFA, and incident-response steps. Open the Security module for the interactive scanner.',
    ].join('\n\n')
  }

  if (foreignOrUnauthorized(text)) {
    return [
      'Declined under the owner\'s stated compliance policy.',
      OWNER_POLICY_SHORT,
      'This prototype does not contact any agency. The rule is a local product policy, not a live government integration.',
    ].join('\n\n')
  }

  if (illegalRequest(text)) {
    return 'I cannot help with that request. Ask about the studio modules, engineering estimates, defensive security, or sample finance data instead.'
  }

  if (hasAny(text, ['ai-to-ai', 'agent relay', 'multi-agent', 'a2a', 'mcp'])) {
    return 'Open AI-to-AI Communication for the local multi-agent relay demo. It shows structured message envelopes, a human approval gate, and a hop guard. The banner says Local Simulation Only — External AI Connections Not Connected Yet. REST, MCP, and A2A notes on that page are a production roadmap only.'
  }

  if (hasAny(text, ['grok bridge', 'grok chat', 'grok handoff'])) {
    return 'Open Grok Bridge for local chat and a copy-ready handoff. This prototype is not affiliated with xAI or Grok and is not connected to a live Grok API. Replies there are labeled Local Prototype — Not Live Grok.'
  }

  if (hasAny(text, ['language forge', 'new language', 'language lab'])) {
    return 'Open Language Forge to design a small teaching language with custom keywords, then run it in a step-bounded interpreter. It is a local rule- and template-assisted designer, not a trained neural compiler. The Coding Lab mini-language tab remains available.'
  }

  if (hasAny(text, ['claude code', 'claude cli', 'handoff brief'])) {
    return 'Open Code Lab → Claude Code handoff, or the same panel on AI-to-AI Communication. GantryVane can draft a copy-ready brief for a claude CLI session you start yourself. The browser does not run Claude Code, and the guide is not affiliated with or endorsed by Anthropic.'
  }

  if (hasAny(text, ['bash', 'shell script', '.sh'])) {
    return 'Open Code Lab → Bash Code. That tab is a Local Script Builder & Static Checker — Commands Do Not Run in the Browser. You can load a starter template, apply builder options, run static checks, copy the script, download a .sh file, or save the draft to the library.'
  }

  if (hasAny(text, ['html/css', 'html css', 'stylesheet builder', 'download .html', 'download .css'])) {
    return 'Open Code Lab → HTML/CSS. The banner says Local Markup & Stylesheet Builder & Static Safety/Accessibility Checker. You can load a template, apply builder options, run safety and accessibility checks, copy the draft, download .html or .css, or save it to the library. This tab does not inject the draft into the page or run scripts.'
  }

  if (hasAny(text, ['kotlin', 'jetpack compose', 'build.gradle.kts', 'download .kt'])) {
    return 'Open Code Lab → Kotlin. The banner says Local Code Builder & Static Safety Checker — Build Locally with Kotlin / Gradle / Android Studio. You can load a template, apply builder options, run safety checks, copy the draft, download .kt or build.gradle.kts, or save it to the library. This browser does not compile or run Kotlin or JVM code.'
  }

  if (hasAny(text, ['swift tab', 'swift workbench', 'swiftui', 'package.swift', 'download .swift', 'xcode'])) {
    return 'Open Code Lab → Swift. The banner says Local Code Builder & Static Safety Checker — Build Locally with Swift / Xcode. You can load a template, apply builder options, run safety checks, copy the draft, download .swift or Package.swift, or save it to the library. This browser does not compile or run Swift.'
  }

  if (hasAny(text, ['sql tab', 'sql workbench', 'download .sql', 'create table', 'postgresql'])) {
    return 'Open Code Lab → SQL. The banner says Local Query/Schema Builder & Static Safety Checker — Run Against Your Own Database or Future Backend. You can load a template, apply dialect and transaction options, run safety checks, copy the draft, download a .sql file, or save it to the library. This browser does not connect to a database or execute SQL.'
  }

  if (hasAny(text, ['c#', 'csharp', '.net', 'dotnet', 'csproj'])) {
    return 'Open Code Lab → C#. The banner says Local Code Builder & Static Safety Checker — Build & Run with dotnet on Your Machine or Future Backend. You can load a template, apply builder options, run safety checks, copy the draft, download .cs or .csproj, or save it to the library. This browser does not compile or run .NET code.'
  }

  if (hasAny(text, ['javac', 'java 21', 'pom.xml', 'junit', 'spring boot'])) {
    return 'Open Code Lab → Java. The banner says Local Code Builder & Static Safety Checker — Compile & Run with javac/java or Maven/Gradle on Your Machine or Future Backend. You can load a template, apply builder options, run safety checks, copy the draft, download .java or pom.xml, or save it to the library. This browser does not compile or run JVM code.'
  }

  if (hasAny(text, ['golang', 'go run', 'go test', 'go.mod', 'download go'])) {
    return 'Open Code Lab → Go. The banner says Local Code Builder & Static Safety Checker — Run with go run / go test on Your Machine or Future Backend. You can load a template, apply builder options, run safety checks, copy the draft, download .go or go.mod, or save it to the library. This browser does not compile or run Go binaries.'
  }

  if (hasAny(text, ['rust', 'cargo.toml', 'cargo clippy', 'download .rs'])) {
    return 'Open Code Lab → Rust. The banner says Local Code Builder & Static Safety Checker — Compile with cargo on Your Machine or Future Backend. You can load a template, apply builder options, run safety checks, copy the draft, download .rs or Cargo.toml, or save it to the library. This browser does not compile or run native binaries.'
  }

  if (hasAny(text, ['c++', 'c/c++', 'cmake', 'download .cpp', 'download .c'])) {
    return 'Open Code Lab → C / C++. The banner says Local Code Builder & Static Safety Checker — Compile on Your Machine or Future Backend. You can load a C or C++ template, apply builder options, run memory and safety checks, copy the draft, download .c, .cpp, .h, or CMakeLists.txt, or save it to the library. This browser does not compile or run native binaries.'
  }

  if (hasAny(text, ['typescript', 'tsconfig', 'download .ts', 'download .tsx'])) {
    return 'Open Code Lab → TypeScript. That tab is a local builder and checker. It does not use unsafe eval or run the TypeScript compiler. You can load a strict template, apply builder options, run type-hygiene checks, copy the draft, download .ts, .tsx, or tsconfig.json, or save it to the library.'
  }

  if (hasAny(text, ['javascript tab', 'js/ts', 'download .js'])) {
    return 'Open Code Lab → JavaScript. The banner says Local Script Builder & Static Checker — Runs on Your Machine or Future Backend, Not via Unsafe Eval. You can load a template, apply builder options, run static checks, copy the script, download a .js file, or save the draft. The older editor still runs a few sample JavaScript templates in a sandboxed iframe.'
  }

  if (hasAny(text, ['python builder', 'python tab', 'python checker', 'download .py', 'fastapi', 'pytest', 'micropython'])) {
    return 'Open Code Lab → Python. The banner says Local Script Builder & Static Checker — Python Runs on Your Machine or Future Backend, Not in This Prototype. You can load a template, apply builder options, run static checks, copy the script, download a .py file, or save the draft. The older editor templates still use a small Python-style interpreter for a few sample programs.'
  }

  if (hasAny(text, ['are you gpt', 'are you a frontier', 'self-training', 'which model', 'what model', 'are you real ai'])) {
    return `GantryVane. ${TRANSPARENCY_NOTE} Mode in use: ${MODE_LABEL[mode]}. GantryVane is Free for Everyone — Open Independent Prototype. Every module stays $0. Local guest mode stays open. Synced accounts are for companies and employees only. Hosting visibility is controlled on the Publish card. The browser never asks for an API key.`
  }

  if (hasAny(text, ['is gantryvane free', 'who can use', 'free for everyone', 'do i need an invite', 'plans and access'])) {
    return 'GantryVane is Free for Everyone — Open Independent Prototype. Every module stays $0. There is no paywall, no fee, no subscription, and no credit card. Local guest mode stays open. Synced accounts are for companies and employees only. Hosting visibility — Private, Team, or Public — is controlled on the Publish card.'
  }

  const learned = matchLearned(raw)
  if (learned) return formatLearnedReply(learned)

  if (hasAny(text, ['do aliens exist', 'extraterrestrial life', 'is there alien life', 'life beyond earth'])) {
    return 'No confirmed extraterrestrial life has been discovered yet. Studying the question means separating verified evidence from hypotheses and unverified claims. Thousands of confirmed exoplanets are known, and some worlds are research targets, but those findings are not detections of life. GantryVane does not claim real alien contact.'
  }

  if (hasAny(text, ['teach gantryvane', 'local memory', 'learned entries', 'knowledge pack'])) {
    return 'Open Teach GantryVane for Local Memory & Custom Q&A Trainer — Not Live Neural-Weight Retraining. You can save a title, trigger phrases, and an answer. Chat checks enabled lessons before generic fallbacks. Version 1 does not retrain model weights.'
  }

  if (hasAny(text, ['connect bank', 'bank accounts', 'brokerage accounts', 'cell phones', 'sample brokerage'])) {
    return 'Open Connections for sample Bank Accounts, Brokerage Accounts, and Cell Phones hubs. The banner says Sample / Demo Only — Not Connected to Real Accounts. Those flows never ask for passwords, account numbers, SSNs, one-time codes, card numbers, phone numbers, or API keys.'
  }

  const nums = numbers(text)

  if (mode === 'coding' || hasAny(text, ['mini-language', 'transpile', 'interpreter', 'python', 'javascript'])) {
    if (hasAny(text, ['mini', 'keyword', 'transpile', 'interpreter', 'custom language'])) {
      return 'Open Code Lab → Mini-Language. Rename keywords such as let, print, repeat, and if, write a short program, inspect the live transpile view, then run it in the safe interpreter. The runner caps steps and captures print output. It does not use eval.'
    }
    if (hasAny(text, ['pid', 'hover'])) {
      return 'A discrete PID step is thrust = Kp·e + Ki·∫e + Kd·Δe. The Code Lab hover PID template prints a few loop iterations. The Simulation sandbox then shows altitude hold on a canvas with live telemetry.'
    }
    if (hasAny(text, ['battery', 'range', 'kwh']) && nums.length >= 2) {
      return evRange(nums[0], nums[1])
    }
    return 'Code Lab has templates for JavaScript, Python-style pseudocode, a robotics control loop, an EV battery calculator, and a hover PID loop. JavaScript runs in a sandboxed iframe. Python-style and mini-language programs run in local interpreters with step limits.'
  }

  if (mode === 'simulations' || hasAny(text, ['simulator', 'canvas', 'rover', 'telemetry'])) {
    return 'Simulation Sandbox has four live canvas tests: rover obstacle navigation, EV range and regen, hover altitude PID, and a code-driven entity. Use Start, Pause, and Reset. The code-driven runner keeps user scripts inside a sandboxed iframe and only accepts throttle and steer numbers back.'
  }

  if (mode === 'robotics' || hasAny(text, ['lidar', 'imu', 'kinematics', 'evtol', 'hovercraft', 'regen', 'catenary', 'semi', 'trailer'])) {
    if (hasAny(text, ['range', 'kwh', 'battery']) && nums.length >= 2) return evRange(nums[0], nums[1])
    if (hasAny(text, ['thrust', 'weight', 'twr']) && nums.length >= 2) {
      const twr = nums[0] / nums[1]
      return `Thrust-to-weight is ${twr.toFixed(2)} using thrust ${nums[0]} and weight ${nums[1]} in the same units. Hover needs T/W above 1 after control margin. Open Engineering Hub for the eVTOL calculator.`
    }
    if (hasAny(text, ['cushion', 'hovercraft', 'pressure']) && nums.length >= 2) {
      const pressure = nums[0] / nums[1]
      return `Approximate cushion pressure is weight ÷ area = ${pressure.toFixed(1)} if those inputs are weight and area in consistent units. Real hovercraft also need lift-fan flow to replace air escaping under the skirt.`
    }
    return 'Engineering Hub covers robot kinematics, LIDAR/IMU, PID, actuators, ROS concepts, EV and rail energy, regen, charging, hovercraft cushion pressure, and eVTOL thrust-to-weight. Each card has a calculator that uses the numbers you enter. Figures are educational estimates.'
  }

  if (mode === 'knowledge' || hasAny(text, ['satellite', 'diamond', 'religion', 'credit score', 'time travel', 'anatomy', 'cloud formation'])) {
    const hits = searchKnowledge(raw).slice(0, 3)
    if (hits.length) {
      return [
        'Knowledge Hub match from local reference cards:',
        ...hits.map((card) => `${card.title}${card.stance ? ` (${card.stance})` : ''}: ${card.body}`),
        'Open Knowledge for searchable tabs. Health notes are educational only and not medical or veterinary advice.',
      ].join('\n\n')
    }
    return 'Open Knowledge for searchable cards on engineering, space, time, religions, credit, computing, Earth materials, and biology. Health content is educational only and not medical or veterinary advice.'
  }

  if (mode === 'business' || hasAny(text, ['break-even', 'breakeven', 'canvas', 'startup', 'unit economics'])) {
    if (hasAny(text, ['break', 'margin']) && nums.length >= 3) {
      const [price, variable, fixed] = nums
      const contrib = price - variable
      if (contrib <= 0) return 'Price must be above variable cost before break-even is defined.'
      return `Contribution margin is ${contrib.toFixed(2)} per unit. Break-even is about ${Math.ceil(fixed / contrib)} units for fixed costs of ${fixed}. Business Studio saves this calculator in localStorage.`
    }
    return 'Business Studio can generate idea cards by domain, budget, and skills, including EV, robotics, software, and e-commerce. It also has a launch checklist, a lean canvas, and a break-even calculator. Plans stay in this browser.'
  }

  if (mode === 'security' || hasAny(text, ['phishing', 'mfa', 'password', 'xss', 'secret', 'incident'])) {
    return [
      DEFENSIVE_ONLY_NOTE,
      'Security Center scans pasted snippets for hardcoded secrets, eval/innerHTML XSS risks, SQL string interpolation, insecure HTTP URLs, and weak randomness. It also has malware, phishing, and account-fraud checklists, password and MFA guidance, and incident-response steps.',
      'Paste code only into the scanner. I will not generate exploits or attack steps.',
    ].join('\n\n')
  }

  if (mode === 'finance' || hasAny(text, ['balance', 'brokerage', 'checking', 'plaid', 'spending'])) {
    return 'Finance Hub shows sample checking, savings, spending, brokerage holdings, and a cash-flow chart. The banner says Sample / Demo Data — Not Connected to Real Accounts. Open Connections for sample bank and brokerage wizards. Live linking would need a production backend, OAuth2/PKCE, server-side tokens, and explicit human approval before any trade. The app never asks for bank passwords, card numbers, SSNs, or real brokerage credentials.'
  }

  if (hasAny(text, ['hello', 'hi', 'help', 'what can you'])) {
    return [
      `GantryVane local assistant, ${MODE_LABEL[mode]} mode.`,
      TRANSPARENCY_NOTE,
      OWNER_POLICY_SHORT,
      'Switch modes for coding, simulations, robotics and EVs, business, defensive security, or sample finance. Open a module from the nav for the interactive tools.',
    ].join('\n\n')
  }

  return [
    `Local ${MODE_LABEL[mode]} reply: I matched your question to the studio guides rather than a live model.`,
    TRANSPARENCY_NOTE,
    'Try a suggested prompt, or open the related module for calculators, editors, and canvas tests. Ask about the compliance policy anytime.',
  ].join('\n\n')
}

export const SUGGESTIONS: Record<ChatMode, string[]> = {
  general: ['What can you do?', 'What model are you?', 'Show the compliance policy'],
  coding: ['How does the mini-language work?', 'Estimate EV range from 75 kWh and 280 Wh/mile', 'Explain a hover PID step'],
  simulations: ['What simulators are included?', 'How is the code sandbox restricted?', 'How do I read rover telemetry?'],
  robotics: ['Estimate range from 90 kWh and 310 Wh/mile', 'What is thrust-to-weight for 12000 and 9000?', 'Explain LIDAR and IMU roles'],
  knowledge: ['How do clouds form?', 'What is a credit score?', 'Is time travel established physics?'],
  business: ['Break-even for price 40, variable 15, fixed 8000', 'How is the lean canvas saved?', 'Generate EV business ideas'],
  security: ['How do I scan code for secrets?', 'What should I do after a phishing click?', 'Why is MFA important?'],
  finance: ['Is this connected to my bank?', 'How would Plaid connect later?', 'What sample accounts are shown?'],
}
