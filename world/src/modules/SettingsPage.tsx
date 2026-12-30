import { InstallApp } from '../components/InstallApp'
import { VoiceSettings } from '../components/VoiceSettings'
import type { ThemeMode } from '../types'

type Props = {
  theme: ThemeMode
  onTheme: (theme: ThemeMode) => void
  onOpenPolicy: () => void
  onOpenPrivacy: () => void
  onReset: () => void
}

export function SettingsPage({ theme, onTheme, onOpenPolicy, onOpenPrivacy, onReset }: Props) {
  return (
    <div className="stack">
      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Install App</h2>
        <p className="muted">Install GantryVane on a phone, tablet, laptop, or desktop when the browser supports it.</p>
        <InstallApp />
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Voice and language</h2>
        <p className="muted">Choose the language used for read-aloud and dictation. Auto-speak stays off until you enable it.</p>
        <VoiceSettings />
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Appearance</h2>
        <div className="row">
          <button className={`chip ${theme === 'dark' ? 'active' : ''}`} onClick={() => onTheme('dark')}>Dark</button>
          <button className={`chip ${theme === 'light' ? 'active' : ''}`} onClick={() => onTheme('light')}>Light</button>
        </div>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>AI Provider Ready</h2>
        <div className="banner">
          Version 1 answers from local built-in logic. No LLM API key is required, and this page does not ask for one.
        </div>
        <p>
          If the server has an optional OpenAI or xAI key, signed-in chat may send the question and grounded notes to that provider. The key stays in backend secrets or host environment variables, never in browser code, localStorage, or a public bundle. When both keys are set, signed-in chat shows xAI and OpenAI choices. The default is `AI_PROVIDER=xai` or `AI_PROVIDER=openai` when that key is present; otherwise xAI is used if its key is set, and OpenAI is used if only the OpenAI key is set. When server TTS is enabled, text read aloud is sent to the xAI TTS API. Playback is labeled AI-Generated Speech (xAI Custom Voice).
        </p>
        <ol>
          <li>Keep the chat UI in the client.</li>
          <li>Send the user message to a server route you control.</li>
          <li>Have that route read the provider key from a server secret.</li>
          <li>Return only the model reply to the browser.</li>
          <li>Keep the same transparency, defensive-security, and owner compliance rules on the server.</li>
        </ol>
        <p className="muted">
          Do not paste API keys into this prototype. There is no key field here on purpose.
        </p>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Compliance, Access & Governance</h2>
        <p>
          Read the owner&apos;s stated policy, the free-for-everyone access note, the password documentation, and the clear statement that this app is not a government product. Hosting visibility is controlled on the Publish card.
        </p>
        <button className="primary" onClick={onOpenPolicy}>Open compliance policy</button>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>About</h2>
        <p>AI World is for tech advancements people can build. Residents are simulated AI, not conscious beings. They help with research, math, blueprints, and safe maker projects.</p>
        <button className="ghost" onClick={onOpenPrivacy}>Open privacy, encryption, and data protection</button>
      </section>

      <section className="panel stack">
        <h2 style={{ margin: 0 }}>Local data</h2>
        <p className="muted">Chat history, theme, business plans, checklists, mini-language aliases, relay transcripts, and language, SQL, or HTML/CSS drafts stay in this browser.</p>
        <button className="ghost" onClick={onReset}>Clear local studio data</button>
      </section>
    </div>
  )
}
