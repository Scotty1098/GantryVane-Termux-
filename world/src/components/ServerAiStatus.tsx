import { useEffect, useState } from 'react'
import { api } from '../lib/api'

type Status = { mode: string; liveExternalLlm: boolean; llmProvider?: string; availableProviders?: Array<'xai' | 'openai'>; forwardingNotice?: string; ttsConfigured?: boolean; lessonsIndexed: number; dbReady: boolean }

export function ServerAiStatus() {
  const [status, setStatus] = useState<Status | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    void api<Status>('/api/ai/status').then((result) => {
      if (cancelled) return
      if (result.ok) setStatus(result.data)
      else setError(result.error)
    })
    return () => { cancelled = true }
  }, [])

  if (error) return <span className="chip">Server AI: offline · local replies</span>
  if (!status) return <span className="chip">Server AI: checking</span>
  const providers = (status.availableProviders || []).map((item) => item === 'openai' ? 'OpenAI' : 'xAI')
  const providerLabel = providers.length > 1 ? providers.join(' or ') : (status.llmProvider || providers[0] || 'the configured provider')
  return (
    <span className="chip">
      Server AI: {status.liveExternalLlm ? `LLM-enhanced · questions may be sent to ${providerLabel}` : 'built-in RAG'}{status.ttsConfigured ? ' · read-aloud text may be sent to xAI TTS' : ''} · {status.lessonsIndexed} lessons
    </span>
  )
}
