const URL = import.meta.env.VITE_CHAT_URL

// Keeps API-shaped history across the session so the proxy has context.
const history = []

export async function ask(text, onDelta) {
  if (!URL) throw new Error('proxy offline — email me instead')
  // history is committed only after a successful round trip: a failed turn is
  // forgotten, so retries never send consecutive user turns (the API 400s on those)
  const turn = { role: 'user', content: text }
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages: [...history, turn].slice(-12) }),
  })
  if (res.status === 429) throw new Error('rate limited — give it a few minutes')
  if (!res.ok) throw new Error('proxy offline — email me instead')

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let full = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = decoder.decode(value, { stream: true })
      full += chunk
      onDelta(chunk)
    }
  } catch {
    throw new Error('connection dropped — try again')
  }
  full += decoder.decode() // flush a trailing partial multi-byte sequence
  history.push(turn, { role: 'assistant', content: full })
}
