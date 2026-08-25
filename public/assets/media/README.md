# Generated media manifest

Drop files here with these exact names — the scene picks them up automatically
(missing files fall back to flat colors). Keep every image under ~500KB
(JPEG/WebP where possible); total media budget ≤ 4MB.

Shared art direction for all prompts: warm golden-hour palette (amber #e8933f,
cream #f0e6d4, deep plum #241a33), cinematic, film grain, NO purple/cyan neon,
no text unless specified.

| File | Size | Prompt |
|---|---|---|
| `window-skyline.jpg` | 2048×1408 | "View from a high-rise apartment window: Bengaluru India skyline at golden-hour sunset, low warm sun over hazy silhouetted buildings and distant cranes, amber and plum sky, a few lit windows, soft atmospheric haze, cinematic photo" |
| `dog.jpg` | 512×394 | REAL photo of the dog — do not generate |
| `patent-frame.png` | 512×370 | "Elegant patent certificate document in a thin frame, cream paper, formal engraved border, small seal, illegible fine print, warm light" |
| `vinyl-resumagic.png` | 1024×1024 | "Vinyl record album cover art: a paper resume folding into an origami rocket, flat illustration, amber/cream/plum palette, title text 'RESUMAGIC' in small type" |
| `vinyl-rapidml-toolkit.png` | 1024×1024 | "Vinyl record album cover art: retro toolbox spilling geometric charts and dials, flat illustration, amber/cream/plum palette, title text 'RAPIDML'" |
| `vinyl-document-bot.png` | 1024×1024 | "Vinyl record album cover art: a stack of documents with a friendly robotic eye reading them, flat illustration, amber/cream/plum palette, title text 'DOC BOT'" |
| `vinyl-agrismart.png` | 1024×1024 | "Vinyl record album cover art: stylized crop field with weather icons and circuit-like furrows at sunset, flat illustration, amber/green/plum palette, title text 'AGRISMART'" |
| `poster-1.png` | 768×1075 | "Minimal gig-poster style print about machine intelligence, abstract sun and grid motif, warm amber/plum palette, small illegible caption text" |
| `screen-laptop.png` | 1024×627 | "Dark IDE code editor screenshot, warm amber syntax highlighting on deep plum background, terminal pane at bottom, no readable words" |
| `screen-monitor.png` | 2048×683 | Screenshot of the real Terminal (see below) — do not generate |

## screen-monitor.png

Take a real screenshot so the in-scene monitor matches the finale terminal:
run the site, scroll to the terminal, type `help`, screenshot the terminal
window at ~21:9, crop, save here.

Vinyl file names must match `slugOf(project)` in `src/scene/props/VinylWall.jsx`
(lowercased project name, non-alphanumerics → `-`): resumagic,
rapidml-toolkit, document-bot, agrismart.
