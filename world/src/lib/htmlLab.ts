export type HtmlTemplate = {
  id: string
  name: string
  kind: 'html' | 'css'
  script: string
}

export type HtmlFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type HtmlBuilderOptions = {
  csp: boolean
  viewport: boolean
  landmarks: boolean
  reducedMotion: boolean
}

export const HTML_STARTER = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>GantryVane sample page</title>
    <link rel="stylesheet" href="styles.css">
  </head>
  <body>
    <header>
      <h1>Sample page</h1>
    </header>
    <main>
      <p>Draft markup only. This prototype does not inject the page into the studio.</p>
    </main>
    <footer>
      <p>Independent prototype</p>
    </footer>
  </body>
</html>
`

export const CSS_STARTER = `:root {
  --bg: #f4f7fb;
  --text: #14202c;
  --accent: #0f8f84;
}

body {
  margin: 0;
  color: var(--text);
  background: var(--bg);
  font-family: "Segoe UI", sans-serif;
}

:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}
`

const REDUCED_MOTION = `
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none;
    transition: none;
  }
}
`

const CSP_META = '    <meta http-equiv="Content-Security-Policy" content="default-src \'self\'; object-src \'none\'; base-uri \'self\'">'
const VIEWPORT_META = '    <meta name="viewport" content="width=device-width, initial-scale=1">'

export const HTML_TEMPLATES: HtmlTemplate[] = [
  {
    id: 'shell',
    name: 'Accessible page shell',
    kind: 'html',
    script: HTML_STARTER,
  },
  {
    id: 'dashboard',
    name: 'Dashboard cards',
    kind: 'html',
    script: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Sample dashboard</title>
    <style>
      .cards { display: grid; gap: 1rem; grid-template-columns: 1fr; }
      @media (min-width: 720px) {
        .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .card { display: flex; flex-direction: column; gap: 0.5rem; padding: 1rem; }
    </style>
  </head>
  <body>
    <header><h1>Sample dashboard</h1></header>
    <main class="cards">
      <article class="card">
        <h2>Pack voltage</h2>
        <p>Sample reading only.</p>
      </article>
      <article class="card">
        <h2>State of charge</h2>
        <p>Sample reading only.</p>
      </article>
    </main>
    <footer><p>Independent prototype</p></footer>
  </body>
</html>
`,
  },
  {
    id: 'tokens',
    name: 'Theme tokens',
    kind: 'css',
    script: `:root {
  --bg: #f4f7fb;
  --text: #14202c;
  --accent: #0f8f84;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0c1117;
    --text: #e8eef6;
    --accent: #3dd6c6;
  }
}

body {
  color: var(--text);
  background: var(--bg);
}
`,
  },
  {
    id: 'form',
    name: 'Accessible form',
    kind: 'html',
    script: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Sample form</title>
  </head>
  <body>
    <main>
      <h1>Sample note</h1>
      <form>
        <label for="note-title">Title</label>
        <input id="note-title" name="title" type="text" autocomplete="off">
        <p id="note-help">Use sample text only.</p>
        <label for="note-body">Note</label>
        <textarea id="note-body" name="body" aria-describedby="note-help"></textarea>
        <button type="submit">Save sample</button>
      </form>
    </main>
  </body>
</html>
`,
  },
  {
    id: 'nav',
    name: 'Mobile-first navbar',
    kind: 'html',
    script: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Sample navigation</title>
    <style>
      .nav { display: flex; flex-direction: column; gap: 0.5rem; }
      @media (min-width: 720px) {
        .nav { flex-direction: row; }
      }
    </style>
  </head>
  <body>
    <header>
      <nav class="nav" aria-label="Primary">
        <a href="#main">Home</a>
        <a href="#notes">Notes</a>
      </nav>
    </header>
    <main id="main">
      <h1>Sample navigation</h1>
    </main>
  </body>
</html>
`,
  },
  {
    id: 'pwa',
    name: 'PWA head tags',
    kind: 'html',
    script: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0c1117">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Sample">
    <link rel="manifest" href="manifest.json">
    <link rel="apple-touch-icon" href="icon.png">
    <title>Sample installable page</title>
  </head>
  <body>
    <main>
      <h1>Sample installable page</h1>
    </main>
  </body>
</html>
`,
  },
  {
    id: 'print',
    name: 'Print stylesheet',
    kind: 'css',
    script: `body {
  color: #14202c;
  background: #ffffff;
}

:focus-visible {
  outline: 3px solid #0f8f84;
  outline-offset: 2px;
}

@media print {
  nav, .no-print { display: none; }
  body { color: #000000; background: #ffffff; }
  a[href]::after { content: " (" attr(href) ")"; }
}
`,
  },
]

export const HTML_CHEATSHEET = [
  { title: 'Semantic landmarks', body: 'Use header, nav, main, and footer so assistive technology can jump through the page. One main landmark is enough.' },
  { title: 'Flexbox vs Grid', body: 'Flexbox lays items in one direction. Grid places items in rows and columns. Use Grid for card dashboards and Flexbox for a navbar.' },
  { title: 'CSS variables', body: 'Custom properties such as --bg and --text keep light and dark theme tokens in one place.' },
  { title: 'clamp() type', body: 'clamp(1rem, 2vw + 0.8rem, 1.5rem) scales type between a minimum and a maximum without a separate media query.' },
  { title: 'Contrast, focus, and ARIA', body: 'Keep text contrast readable, show a :focus-visible outline, and use ARIA only when a native label or landmark is not enough.' },
  { title: 'Meta security headers', body: 'A Content-Security-Policy meta tag can limit script and object sources. Prefer a real response header on a future backend. This tab does not enforce the policy.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

function looksLikeHtml(script: string): boolean {
  return /<!doctype html|<html\b|<head\b|<body\b/i.test(script)
}

function addFinding(findings: HtmlFinding[], script: string, index: number, finding: Omit<HtmlFinding, 'line'>) {
  findings.push({ ...finding, line: lineNumber(script, Math.max(0, index)) })
}

export function checkHtmlScript(script: string): HtmlFinding[] {
  const findings: HtmlFinding[] = []
  const rules: { id: string; severity: HtmlFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'handler', severity: 'high', title: 'Inline event handler', tip: 'Inline handlers such as onclick or onerror mix behavior into markup. Keep behavior in a separate script file on your own site.', pattern: /\son[a-z]+\s*=/i },
    { id: 'jsurl', severity: 'high', title: 'javascript: URL', tip: 'javascript: URLs can run script from a link. Use a normal https link or a button with a separate script.', pattern: /javascript\s*:/i },
    { id: 'http', severity: 'medium', title: 'http:// asset URL', tip: 'An http:// asset on an https page is mixed content. Use https:// for scripts, styles, images, and frames.', pattern: /(?:src|href)\s*=\s*["']http:\/\//i },
    { id: 'important', severity: 'low', title: '!important overuse', tip: 'Several !important rules make styles hard to override. Prefer clearer selectors and fewer exceptions.', pattern: /!important[\s\S]*!important[\s\S]*!important/i },
  ]

  for (const rule of rules) {
    const match = rule.pattern.exec(script)
    if (!match || match.index === undefined) continue
    addFinding(findings, script, match.index, { id: rule.id, severity: rule.severity, title: rule.title, tip: rule.tip })
  }

  const anchors = script.matchAll(/<a\b[^>]*>/gi)
  for (const match of anchors) {
    const tag = match[0]
    if (/target\s*=\s*["']_blank["']/i.test(tag) && !(/noopener/i.test(tag) && /noreferrer/i.test(tag))) {
      addFinding(findings, script, match.index ?? 0, {
        id: 'blank',
        severity: 'medium',
        title: 'target="_blank" without rel',
        tip: 'A new tab link should include rel="noopener noreferrer" so the opened page cannot reach back into this one.',
      })
      break
    }
  }

  const iframe = /<iframe\b[^>]*>/i.exec(script)
  if (iframe && iframe.index !== undefined && !/\bsandbox\b/i.test(iframe[0])) {
    addFinding(findings, script, iframe.index, {
      id: 'iframe',
      severity: 'high',
      title: 'iframe missing sandbox',
      tip: 'Add a sandbox attribute and grant only the permissions the frame needs.',
    })
  }

  const img = /<img\b[^>]*>/i.exec(script)
  if (img && img.index !== undefined && !/\balt\s*=/i.test(img[0])) {
    addFinding(findings, script, img.index, {
      id: 'alt',
      severity: 'medium',
      title: 'Image missing alt',
      tip: 'Give every img an alt attribute. Use alt="" when the image is decorative.',
    })
  }

  const input = /<input\b[^>]*>/i.exec(script)
  if (input && input.index !== undefined && !/<label\b/i.test(script) && !/\baria-label(?:ledby)?\s*=/i.test(script)) {
    addFinding(findings, script, input.index, {
      id: 'label',
      severity: 'medium',
      title: 'Input without a label hint',
      tip: 'Associate each input with a label, or give it aria-label or aria-labelledby.',
    })
  }

  if (/outline\s*:\s*none/i.test(script) && !/:focus-visible/i.test(script)) {
    const index = script.search(/outline\s*:\s*none/i)
    addFinding(findings, script, index, {
      id: 'outline',
      severity: 'medium',
      title: 'outline: none without :focus-visible',
      tip: 'Do not remove focus outlines unless a :focus-visible style still shows keyboard focus.',
    })
  }

  if (looksLikeHtml(script)) {
    if (!/<meta\b[^>]*charset\s*=/i.test(script)) {
      addFinding(findings, script, 0, {
        id: 'charset',
        severity: 'medium',
        title: 'Missing meta charset',
        tip: 'Add <meta charset="utf-8"> near the start of head.',
      })
    }
    if (!/<meta\b[^>]*name\s*=\s*["']viewport["']/i.test(script)) {
      addFinding(findings, script, 0, {
        id: 'viewport',
        severity: 'medium',
        title: 'Missing viewport meta',
        tip: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> so the layout can fit a phone.',
      })
    }
    if (/<html\b/i.test(script) && !/<html\b[^>]*\blang\s*=/i.test(script)) {
      const index = script.search(/<html\b/i)
      addFinding(findings, script, index, {
        id: 'lang',
        severity: 'medium',
        title: 'Missing lang on html',
        tip: 'Set lang on the html element, for example lang="en", so assistive technology can choose the right language.',
      })
    }
  }

  return findings
}

export function applyHtmlBuilder(script: string, options: HtmlBuilderOptions): string {
  let next = script.trimEnd() + '\n'
  const html = looksLikeHtml(next)

  if (html && options.csp && !/Content-Security-Policy/i.test(next)) {
    if (/<head\b[^>]*>/i.test(next)) next = next.replace(/<head\b[^>]*>/i, (tag) => `${tag}\n${CSP_META}`)
    else next = `${CSP_META.trim()}\n${next}`
  }
  if (html && options.viewport && !/<meta\b[^>]*name\s*=\s*["']viewport["']/i.test(next)) {
    if (/<head\b[^>]*>/i.test(next)) next = next.replace(/<head\b[^>]*>/i, (tag) => `${tag}\n${VIEWPORT_META}`)
    else next = `${VIEWPORT_META.trim()}\n${next}`
  }
  if (html && options.landmarks && /<body\b/i.test(next) && /<\/body>/i.test(next)) {
    const open = /<body\b[^>]*>/i.exec(next)
    const close = next.search(/<\/body>/i)
    if (open && open.index !== undefined && close > open.index) {
      const start = open.index + open[0].length
      let inner = next.slice(start, close)
      if (!/<header\b/i.test(inner)) inner = `\n    <header>\n      <h1>Sample page</h1>\n    </header>${inner}`
      if (!/<main\b/i.test(inner)) {
        const header = /<header\b[\s\S]*?<\/header>/i.exec(inner)?.[0] ?? ''
        const footer = /<footer\b[\s\S]*?<\/footer>/i.exec(inner)?.[0] ?? ''
        const rest = inner.replace(header, '').replace(footer, '').trim() || '<p>Sample content</p>'
        inner = `${header ? `\n    ${header}` : ''}\n    <main>\n      ${rest}\n    </main>${footer ? `\n    ${footer}` : ''}\n  `
      }
      if (!/<footer\b/i.test(inner)) inner = `${inner.trimEnd()}\n    <footer>\n      <p>Independent prototype</p>\n    </footer>\n  `
      next = `${next.slice(0, start)}${inner}${next.slice(close)}`
    }
  }
  if (options.reducedMotion && !/prefers-reduced-motion/i.test(next)) {
    if (/<\/style>/i.test(next)) next = next.replace(/<\/style>/i, `${REDUCED_MOTION}  </style>`)
    else if (html) next = next.replace(/<\/head>/i, `    <style>${REDUCED_MOTION}    </style>\n  </head>`)
    else next = `${next.trimEnd()}\n${REDUCED_MOTION}`
  }
  return next
}

export function htmlDownloadBody(script: string): string {
  return looksLikeHtml(script) ? script : HTML_STARTER
}

export function cssDownloadBody(script: string): string {
  if (!looksLikeHtml(script)) return script
  const style = /<style\b[^>]*>([\s\S]*?)<\/style>/i.exec(script)
  return style?.[1]?.trim() ? `${style[1].trim()}\n` : CSS_STARTER
}
