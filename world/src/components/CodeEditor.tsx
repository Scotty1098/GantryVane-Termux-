import { tokenizeHighlight } from '../lib/highlight'

type Props = {
  value: string
  onChange: (value: string) => void
  label: string
  minHeight?: number
}

export function CodeEditor({ value, onChange, label, minHeight = 240 }: Props) {
  const tokens = tokenizeHighlight(value)
  return (
    <label className="editor">
      <span className="sr-only">{label}</span>
      <pre className="editor-highlight" aria-hidden="true">
        {tokens.map((token, index) => (
          <span key={`${index}-${token.kind}`} className={`tok-${token.kind}`}>
            {token.text}
          </span>
        ))}
        {'\n'}
      </pre>
      <textarea
        className="editor-input"
        spellCheck={false}
        value={value}
        style={{ minHeight }}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          const highlight = event.currentTarget.previousElementSibling
          if (highlight instanceof HTMLElement) {
            highlight.scrollTop = event.currentTarget.scrollTop
            highlight.scrollLeft = event.currentTarget.scrollLeft
          }
        }}
      />
    </label>
  )
}
