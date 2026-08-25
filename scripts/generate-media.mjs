// Generate AI media assets via the Gemini image API. Sequential, ~3s apart.
// Usage: GEMINI_API_KEY=... node scripts/generate-media.mjs
// Raw outputs land in /tmp/media-raw/<name>.png; post-processing (sips) is a separate step.
import { writeFileSync, mkdirSync } from 'fs'

const KEY = process.env.GEMINI_API_KEY
if (!KEY) { console.error('GEMINI_API_KEY not set'); process.exit(1) }

const RAW_DIR = '/tmp/media-raw'
mkdirSync(RAW_DIR, { recursive: true })

const STYLE = 'Strict warm golden-hour palette: amber #e8933f, soft cream #f0e6d4, deep plum shadows #241a33. Softly diffused warm light, subtle 35mm film grain, gently muted contrast. Absolutely no pure white, no neon, no purple, cyan, or blue glow. Full-bleed edge-to-edge image with no border, no frame, no mockup, no watermark, no signature.'
const REF_PREFIX = 'Match the color grading, warmth, and film grain of the attached reference image exactly. '
const VINYL_PREFIX = 'Flat printed album-cover artwork viewed perfectly straight-on and top-down — a flat graphic illustration on slightly aged matte paper, evenly lit like a scan. NOT a photo of a physical record: no vinyl disc peeking out, no sleeve mockup, no perspective, no drop shadow. The artwork: '

function buildPrompt(job, extra = '') {
  let p = ''
  if (job.useReference) p += REF_PREFIX
  if (job.vinyl) p += VINYL_PREFIX
  p += job.body
  if (extra) p += ' ' + extra
  p += ' ' + STYLE
  return p
}

const JOBS = [
  {
    name: 'window-skyline', aspectRatio: '3:2', useReference: false,
    body: "Photographic view of the Bengaluru city skyline at golden hour, seen from a high apartment window, eye level, straight-on. A low warm sun sits right of center, half-melted into atmospheric haze. Silhouetted mid-rise buildings and apartment towers, one or two distant construction cranes, scattered tiny lit windows beginning to glow. Sky gradient from deep plum at the top through burnt orange to luminous amber at the horizon; the horizon line sits in the lower third. A few distant birds. Soft atmospheric depth haze, slightly soft focus, cinematic. View only — no window frame, no curtains, no interior elements.",
  },
  {
    name: 'vinyl-resumagic', aspectRatio: '1:1', useReference: true, vinyl: true,
    body: "a sheet of resume paper mid-fold, transforming into an origami rocket lifting off, leaving a dotted fold-line trail. Minimalist mid-century flat illustration, amber/cream/plum. Small clean title text 'RESUMAGIC' along the bottom edge, like a record label print.",
  },
  {
    name: 'vinyl-rapidml-toolkit', aspectRatio: '1:1', useReference: true, vinyl: true,
    body: "an open retro metal toolbox spilling geometric bar charts, dials, and gauges like tools. Mid-century flat illustration, amber/cream/plum. Small title text 'RAPIDML' along the bottom edge.",
  },
  {
    name: 'vinyl-document-bot', aspectRatio: '1:1', useReference: true, vinyl: true,
    body: "a tidy stack of paper documents with one large friendly robotic eye calmly reading them, a thin scan-line of amber light crossing the page. Mid-century flat illustration, amber/cream/plum. Small title text 'DOC BOT' along the bottom edge.",
  },
  {
    name: 'vinyl-agrismart', aspectRatio: '1:1', useReference: true, vinyl: true,
    body: "a stylized crop field at sunset where the furrows curve like circuit-board traces toward the horizon, small sun, cloud and rain weather glyphs in the sky. Mid-century flat illustration, amber/muted-green/plum. Small title text 'AGRISMART' along the bottom edge.",
  },
  {
    name: 'poster-1', aspectRatio: '3:4', useReference: true,
    body: "A flat printed gig-poster viewed perfectly straight-on, evenly lit like a scan, matte paper. The design: a minimal abstract composition about machine intelligence — a large half-risen sun made of concentric dashed arcs over a fine grid that bends around it, small illegible caption text at the bottom set like a concert lineup. Screen-print texture, two or three flat ink colors from the amber/cream/plum palette. No perspective, no wall, no frame.",
  },
  {
    name: 'patent-frame', aspectRatio: '4:3', useReference: true,
    body: "A formal patent certificate document, flat and perfectly straight-on like a scan: aged cream paper, ornate engraved border, an official embossed gold-foil seal in the lower corner, a centered heading reading 'PATENT', and several paragraphs of fine print that are deliberately illegible and blurred. Warm archival paper tone. No frame, no wall, no hands, no perspective.",
  },
  {
    name: 'screen-laptop', aspectRatio: '16:9', useReference: true,
    body: "A flat screenshot of a dark-mode code editor filling the entire image, perfectly straight-on with no laptop, no bezel, no keyboard, no reflection. Deep plum-black background; several columns of code with syntax highlighting in amber, cream, and muted orange tones; a slim terminal panel along the bottom with a few lines of output; all text small and unreadable. Softly glowing, slightly dim — like a screen in a dusk-lit room.",
  },
]

const MODELS = ['gemini-3-pro-image', 'gemini-3.1-flash-image']
let servedModel = null

async function callGemini(prompt, aspectRatio, referenceBase64) {
  const parts = [{ text: prompt }]
  if (referenceBase64) parts.push({ inline_data: { mime_type: 'image/jpeg', data: referenceBase64 } })
  const body = {
    contents: [{ parts }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio } },
  }

  let lastErr = null
  for (const model of servedModel ? [servedModel] : MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${KEY}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const text = await res.text()
      lastErr = `${model} HTTP ${res.status}: ${text.slice(0, 300)}`
      if (res.status === 404 || res.status === 400) continue // try fallback model
      throw new Error(lastErr)
    }
    const json = await res.json()
    const cand = json.candidates?.[0]
    const imgPart = cand?.content?.parts?.find((p) => p.inlineData || p.inline_data)
    if (imgPart) {
      servedModel = model
      const data = (imgPart.inlineData || imgPart.inline_data).data
      return { data, model }
    }
    lastErr = `${model} no image part. finishReason=${cand?.finishReason} text=${cand?.content?.parts?.map((p) => p.text).filter(Boolean).join(' ')}`
  }
  throw new Error(lastErr || 'no model produced an image')
}

async function runJob(job, referenceBase64) {
  const prompt = buildPrompt(job)
  console.log(`\n[${job.name}] generating (aspect ${job.aspectRatio}, ref=${job.useReference})...`)
  let attempt = 0
  let lastErr
  while (attempt < 2) {
    attempt++
    try {
      const { data, model } = await callGemini(prompt, job.aspectRatio, job.useReference ? referenceBase64 : null)
      const buf = Buffer.from(data, 'base64')
      const outPath = `${RAW_DIR}/${job.name}.png`
      writeFileSync(outPath, buf)
      console.log(`[${job.name}] OK via ${model}, attempt ${attempt}, ${(buf.length / 1024).toFixed(0)}KB -> ${outPath}`)
      return buf
    } catch (e) {
      lastErr = e
      console.warn(`[${job.name}] attempt ${attempt} failed: ${e.message}`)
    }
  }
  throw new Error(`[${job.name}] failed after retry: ${lastErr?.message}`)
}

async function main() {
  let referenceBase64 = null
  for (const job of JOBS) {
    const buf = await runJob(job, referenceBase64)
    if (job.name === 'window-skyline') referenceBase64 = buf.toString('base64')
    await new Promise((r) => setTimeout(r, 3000))
  }
  console.log(`\nDone. Model served: ${servedModel}`)
}

main().catch((e) => { console.error(e); process.exit(1) })
