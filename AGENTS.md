# AGENTS.md — SproutDesk Two-Agent Studio Constitution

Every AI coding agent working on `harshscdp/sproutdesk`—whether **Claude** (Builder) or **Gemini** (Architect, Researcher, QA Reviewer, Studio Ops)—must follow this rulebook before touching code, art, copy, or deployment config.

---

## 1. Non-Negotiable Product Vows

1. **Zero Forced Login:** Every Free Forever feature works immediately on load with zero signup, zero email gate, and zero modal nags.
2. **Non-Punishing Emotional Design:** Pausing, switching tabs, or stopping early NEVER kills, wilts, or shames the user's plant. Pausing lowers a soft glass cloche ("Resting safely"); unfinished plots wait quietly in dry loam.
3. **100% Browser-Local Privacy:** Persist tasks, sessions, Polaroids, and settings locally in `IndexedDB` + `localStorage` with 1-click JSON export/import. Never add trackers or remote user databases.
4. **$0-Upfront Architecture:** Zero paid runtime APIs, zero LLM calls in the app, zero backend servers.
5. **Commercial Hosting Separation:** Vercel Hobby is strictly for private non-commercial dev previews. All commercial production deploys run on **Cloudflare Pages** ($0 commercial tier).

---

## 2. Hard Anti-AI-Slop Rules ("Avoid X -> Instead Use Y")

| Strictly Forbidden (AI Slop) | Required Replacement (SproutDesk Craft) |
| :--- | :--- |
| Purple/indigo Tailwind gradients (`indigo-500`, `#8b5cf6`, `#a855f7`), glowing blobs | Flat sunlit cream paper (`#FBF5E6`), linen (`#E9E0CC`), and clock-synced Dusk/Twilight tokens from `tokens.css` |
| Inter / Roboto / system-sans-only UI or eyebrow pill badges | `Monogram` (CC0) + `Silkscreen` (OFL) at crisp integer pixel sizes for HUD/timer; `Gaegu` + `Patrick Hand` (OFL) for journal notes |
| Uniform 3-column rounded SaaS cards or 3-4px colored left card stripes | Asymmetric desk workspace: hero `256x160` integer-scaled canvas + 9-slice RPG dialogue bar + tucked Almanac drawer |
| Emoji navigation icons or raw hex values hardcoded in components | Custom `16x16` pixel icons drawn in Greenhouse Almanac 28; CSS variables only (`tokens.css`) |
| Mixels, pillow shading, mixed sprite resolutions, raw `#000000` ink | Strict `16x16` tiles + `16x24` plants, top-left lighting, hue-shifted ramps, `#232634` deep slate-indigo ink |
| Continuous SVG `<feTurbulence>` boiling filters | 3-frame hand-drawn sprite strip stepped at 5-6 FPS (`steps(3, end)`) strictly on small Almanac stamps |
| MP3 loops for ambient soundscapes | Gapless WAV/OGG buffers or pre-baked 4s stereo pink-noise `AudioBuffer` + equal-power `setValueCurveAtTime` crossfades |

---

## 3. Core Technical Invariants

- **Canvas & Scaling:** Logical `256x160` (`16x10` tiles @ `16px`). Measure physical pixels via `ResizeObserver` (`device-pixel-content-box`) with `Math.floor(rect * devicePixelRatio)` Safari fallback. Solve integer `K = max(1, min(floor(W_phys / 256), floor(H_phys / 160)))`, set `canvas.width = 256 * K`, `canvas.style.width = (256 * K / dpr) + 'px'`, and `ctx.imageSmoothingEnabled = false`.
- **Browser Pixel Bug Workarounds:**
  - *WebKit Bug #289023:* Never declare CSS `border` on the same element as a pixelated CSS `background-image`.
  - *Chromium Bug #40669825:* Never animate scaled pixelated DOM sprites via CSS `transform: translate(...)`; animate sprites inside `<canvas>`.
- **Timer Precision:** Compute remaining/elapsed time strictly from `Date.now()` deltas (`startedAt` / `accumulatedMs`), never by counting `setInterval` ticks.
- **Battery & Accessibility:** Throttle idle canvas loops to <=10 FPS; drop to 0 FPS when `document.hidden === true`; honor `prefers-reduced-motion: reduce` + an in-app "Still Sketchbook" toggle (`transition-duration: 0.01ms` so `transitionend` hooks never stall).
- **IP & Licensing Hygiene:** Never bundle `OMORI-GAME*.ttf`, franchise characters/cursors/SFX, `Sprout Lands` Basic (non-commercial), or LPC (GPLv3/CC BY-SA). Log every third-party CC0/OFL/MIT asset in `THIRD-PARTY-NOTICES.md`.

---

## 4. Two-Agent Division of Labor

- **Gemini (Architect, Researcher, Weed Checker QA & Studio Ops):** Writes specs, opens `agent:claude` GitHub issues, audits PRs against the 12-point Anti-Slop QA Checklist, updates Notion Roadmap, manages Calendar/Gmail, and triggers private Vercel previews.
- **Claude (Sprout Builder & Local Runner):** Picks up `agent:claude` issues on `feat/<issue-slug>` branches, implements clean TypeScript/React/Canvas code, verifies `npm run build` and responsive/pixel checks locally, fills out `.github/PULL_REQUEST_TEMPLATE.md`, and hands off PRs labeled `review:gemini`.
- **Harsh (Creative Director):** Approves aesthetics, merges reviewed PRs, and directs the next milestone.

---

## 5. Git Conventions

- Branch naming: `feat/issue-<num>-<slug>` or `fix/<slug>`
- Conventional Commits: `feat:`, `fix:`, `style:`, `docs:`, `chore:`
- Never push broken TypeScript builds to `main`.
