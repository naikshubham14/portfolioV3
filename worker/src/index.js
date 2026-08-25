import Anthropic from '@anthropic-ai/sdk'
import { buildSystemPrompt } from './prompt.js'
import * as profile from '../../src/data/content.js'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
}

const HOURLY_LIMIT = 30

function validMessages(messages) {
  return (
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= 40 &&
    messages.every(
      (m) =>
        ['user', 'assistant'].includes(m.role) &&
        typeof m.content === 'string' &&
        m.content.length <= 2000,
    )
  )
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS })
    if (request.method !== 'POST') return new Response('not found', { status: 404, headers: CORS })

    // ponytail: KV read-then-write isn't atomic — coarse limiting is fine for
    // a portfolio; switch to Durable Objects if abuse ever shows up.
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
    const key = `rl:${ip}`
    const count = Number((await env.RATE.get(key)) ?? 0)
    if (count >= HOURLY_LIMIT) return new Response('rate limited', { status: 429, headers: CORS })
    await env.RATE.put(key, String(count + 1), { expirationTtl: 3600 })

    let messages
    try {
      ;({ messages } = await request.json())
    } catch {
      return new Response('bad request', { status: 400, headers: CORS })
    }
    if (!validMessages(messages)) return new Response('bad request', { status: 400, headers: CORS })

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
    const stream = client.messages.stream({
      model: 'claude-haiku-4-5',
      max_tokens: 512, // cost cap for a public endpoint
      system: buildSystemPrompt(profile),
      messages,
    })

    const encoder = new TextEncoder()
    const body = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              controller.enqueue(encoder.encode(event.delta.text))
            }
          }
        } catch {
          controller.enqueue(encoder.encode('\n[proxy hiccup — ask again]'))
        }
        controller.close()
      },
    })
    return new Response(body, {
      headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8' },
    })
  },
}
