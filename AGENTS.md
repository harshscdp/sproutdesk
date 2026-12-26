# AGENTS.md

Operational guardrails for coding agents working in `harshscdp/sproutdesk`. Keep this file short; when adding a rule, include a brief reason in parentheses so future maintainers know when it is safe to prune.

## Stack and Commands

* Stack: Vite, React 18+, TypeScript (strict), Tailwind CSS, IndexedDB (`idb`), Web Audio API, HTML5 Canvas (`320x180` virtual grid), Cloudflare Pages + Worker + R2.
* Verify before every commit once `src/` is scaffolded:
  * `npm run typecheck`
  * `npm run lint`
  * `npm run test`
  * `npm run build`

## Read Before Editing

* Visual palette, pixel grid, OKLab LUT, and fonts: `docs/DESIGN_SYSTEM.md`
* Timer modes, Dewdrop loop, Safari/PiP resilience, and data schema: `docs/PRODUCT_SPEC.md`
* Cloudflare Worker/R2 Pro delivery, Dodo Payments, legal routes: `docs/MONETIZATION_AND_LAUNCH.md`

## Core Engineering Invariants

1. **Zero forced login and zero PII telemetry** (India's DPDP Rules 2025 prohibit tracking under-18 students; the free app collects zero personal data and works offline on first load).
2. **Non-punishing state machine** (preventing streak-break abandonment is our core differentiator; pausing or closing a tab puts sweet basil under a glass cloche and never kills or shames the user).
3. **Trademark hygiene** (Francesco Cirillo enforces "Pomodoro" trademarks commercially; always write "Focus Sprint" and "Gentle Flow" in UI, docs, slugs, and metadata; never reference OMORI or Nintendo/Pokemon names).
4. **Crisp integer pixel rendering** (sub-pixel scaling causes blurry mixels; render at `320x180`, size backing canvas via `ResizeObserver` `devicePixelContentBoxSize`, lock `ctx.imageSmoothingEnabled = false`, and throttle idle loops to 8 FPS with Page Visibility suspension).
5. **Wall-clock timer accuracy** (browsers throttle background `setInterval`; run timer heartbeats in a Web Worker and compute remaining time strictly from `Date.now()` deltas).
6. **Three-tier PiP fallback** (Safari through v27 does not support Document PiP; cascade Document PiP -> Web Worker-driven canvas `captureStream()` on a `16x9px opacity:0.01` `<video>` -> `document.title` countdown).
7. **Safari 7-day ITP defense** (Safari deletes `IndexedDB`, `localStorage`, and caches together after 7 inactive days even with `storage.persist()`; keep 1-click JSON export/import and Home Screen install guidance prominent on Safari).
8. **Zero-emoji public surface** (emojis in README headings, UI buttons, and docs read as AI template slop; use original 16-bit pixel sprites and plain text instead).

## Boundaries

### Always do
* Run `npm run typecheck && npm run lint && npm run test` after code changes.
* Use CSS custom properties from `docs/DESIGN_SYSTEM.md` (reset Tailwind default palette classes via `--color-*: initial;` so indigo/purple defaults cannot compile).
* Respect `prefers-reduced-motion` and keep interactive text pairings at WCAG 2.1 AA (`>= 4.5:1`) or AAA (`>= 7:1`).

### Ask first
* Adding any new runtime npm dependency.
* Changing `IndexedDB` schema versions or JSON export formats (must stay backward-compatible).
* Modifying Cloudflare Worker routes, R2 bindings, or Dodo Payments license verification logic.

### Never do
* Commit API keys, Dodo webhook secrets, R2 credentials, or `.env` files.
* Delete or weaken failing tests to force a green build.
* Commit paid Pro biome assets into this public repository (Pro assets live only in private Cloudflare R2).
* Bundle non-commercial third-party itch.io asset packs (such as Sprout Lands free tier or Modern Interiors free tier).
* Deploy commercial production builds to Vercel Hobby (use Cloudflare Pages for production).
