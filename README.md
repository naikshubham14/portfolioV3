# Workstation

A portfolio as one continuous 3D scene: a workstation at golden hour. Scroll
drives the camera through 7 chapters, each anchored to a desk object (window,
patent frame, vinyl-record wall of projects, monitor, etc.). The finale is
`ask-shubham`, a terminal wired to an LLM that answers questions about me.

## Stack

- React 19 + Vite
- Three.js, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`
- framer-motion (DOM chapter overlay), Tailwind 4
- Cloudflare Workers + Claude Haiku (`ask-shubham` proxy)
- Vitest

## Commands

```bash
npm run dev      # local dev server
npm test         # vitest
npm run build    # production build -> dist/
npm run preview  # serve the production build locally
```

## Worker deploy (`ask-shubham`)

```bash
cd worker
npx wrangler login
npx wrangler kv namespace create RATE   # paste the printed id into worker/wrangler.toml
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler deploy                     # prints the deployed URL
```

Set a **hard spend limit** on that API key's workspace in the Anthropic
Console. Then put the deployed URL in `.env.local` at the repo root:

```
VITE_CHAT_URL=https://ask-shubham.<account>.workers.dev
```

Without `VITE_CHAT_URL` set, the terminal falls back to an offline message
instead of erroring.

## Assets

- `public/assets/media/README.md` — manifest of generated images/textures the
  scene expects (falls back to flat colors if missing).
- `CREDITS.md` — licenses for any 3D models under `public/assets/models/`.
