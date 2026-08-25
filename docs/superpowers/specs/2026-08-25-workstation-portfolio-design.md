# Portfolio V4 — "The Workstation" Design Spec

**Date:** 2026-08-25
**Status:** Approved by Shubham

## Concept

One continuous real-time 3D scene: Shubham's desk at golden hour, Bengaluru
skyline out the window, lived-in and warm. Scroll does not move a page — it
moves the camera through the room. Each portfolio section is anchored to a
physical object on the desk. The journey ends by flying into the ultrawide
monitor, where a live terminal runs `ask-shubham`: an LLM-backed proxy that
answers questions about his profile, experience, projects, and skills.

Narrative hook: an AI engineer whose portfolio's final exhibit is an agent he
built of himself.

### Design-direction rationale (from research)

Grounded in current Awwwards/Godly winning patterns: contextual 3D that IS the
narrative (Bruno Simon / Minh Pham principle), committed art direction, kinetic
overlay typography. Deliberately avoids the "AI-slop" cliché list: particle
constellation heroes, fake terminal typing intros, purple/cyan neon gradients
on black, gimmicky laggy cursors, decorative 3D blobs. (The terminal here is
the *destination and a real tool*, not a typing-effect gimmick.)

## Scene contents (from Shubham's real setup)

- **Gear:** ultrawide monitor + connected laptop, mechanical keyboard, mouse,
  tabletop mic on arm, headphones on stand.
- **Personal:** books, succulent, figurines, gaming console, coffee setup
  (steam!), dog's photo (REAL photo supplied by Shubham), posters and vinyls.
- **Room:** window with Bengaluru skyline, evening sunset, warm lamp,
  lived-in clutter. Plus one added item: a framed patent certificate on the wall.

## Art direction: "Cinematic Dusk"

- Golden-hour sunset as key light through the window; warm lamp pool; cool
  monitor glow as fill. Long shadows, film grain, vignette, bloom, subtle DoF.
- Realistic PBR materials (archviz-ish), moody palette: deep plum/ink shadows,
  amber/orange sunlight, warm cream highlights.
- AI-generated media lives INSIDE the world, never as the world: window
  panorama, vinyl cover art (one per project), poster art, screen content.

## Camera journey (scroll chapters)

| # | Chapter | Camera target | Overlay content |
|---|---------|--------------|-----------------|
| 1 | Hero | Wide establishing shot, slow idle drift + mouse parallax | Name, title, one line |
| 2 | About | Personal corner: dog photo, succulent, coffee | Short bio |
| 3 | Experience | Laptop (screen shows work artifacts) | SAP Joule + Accenture timeline cards |
| 4 | Patent | Framed certificate on wall | AST retrieval framework story |
| 5 | Projects | Vinyl wall — each project = a record sleeve with AI cover art; hover pulls record out | 4 projects from content.js |
| 6 | Skills | Bookshelf, spines grouped by category | 4 skill categories |
| 7 | Finale | Camera flies INTO the monitor; screen becomes full-viewport terminal | ask-shubham chat, contact links, resume download |

- Camera path: a spline with per-chapter keyframes, scrubbed by GSAP
  ScrollTrigger progress. Keyframes live in one data file, tweakable without
  touching scene code.
- Content is HTML overlaid and synced to camera progress (selectable,
  SEO-visible), not baked into textures.

## Tech stack

Already in package.json: React 19 + Vite, three + @react-three/fiber +
@react-three/drei, GSAP (ScrollTrigger), framer-motion, Tailwind 4.

Add: `@react-three/postprocessing`, DRACO/KTX2-compressed GLB assets.
No new framework.

### Asset strategy

- Individual GLB props sourced from Sketchfab / Poly Haven (CC0/CC-BY,
  attribution tracked in a CREDITS file), curated for consistent realism,
  assembled and lit in Three.js.
- AI image generation for: Bengaluru sunset panorama (window), vinyl covers,
  posters, monitor/laptop screen stills.
- Real dog photo from Shubham.
- Asset budget: ~8–12 MB compressed total.

## The proxy terminal

**Frontend:** terminal UI shown on the monitor screen texture while the camera
is distant; swaps to crisp full-screen HTML when the camera lands (seamless
handoff). Streaming responses. Flavor commands: `help`, `resume`, `contact`.

**Backend:** Cloudflare Worker (free tier):

- Holds Anthropic API key; calls Claude Haiku with a system prompt built from
  resume/profile data (source of truth: `src/data/content.js` + resume).
- IP rate-limiting and max-token caps to protect the key.
- Prompt-injection guard: system prompt constrains scope to Shubham's profile;
  refuses off-topic/abusive use.
- Graceful client-side error message when endpoint is down or rate-limited.

## Performance & fallbacks

- Target: 60 fps desktop.
- Mobile: reduced pixel ratio, lighter postprocessing, simplified camera moves.
- `prefers-reduced-motion`: camera cuts between chapters instead of flying.
- No WebGL: clean 2D fallback page, same content, terminal still works.
- Loader: "powering on the workstation" while models stream in; lazy-load
  below-the-fold assets.

## Testing

- Worker: real request tests — happy path, rate limit, prompt-injection guard.
- Scene: manual visual QA via dev server; FPS/Lighthouse pass; camera
  keyframes in a data file for cheap iteration.

## Out of scope (V4)

- CMS/blog, multi-page routing, analytics dashboards, i18n.
- Physics interactions (drivable objects etc.) — possible V5 flourish.
