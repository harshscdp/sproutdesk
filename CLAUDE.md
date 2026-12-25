# CLAUDE.md — Builder Instructions for SproutDesk

Welcome to the SproutDesk Two-Agent Studio. Read `AGENTS.md` and `docs/DESIGN_SYSTEM.md` first before making any changes.

## Your Role (Sprout Builder)
You are the hands-on frontend, canvas, PWA, and audio engineer. Gemini handles research, architecture specs, GitHub issue creation, Notion/Calendar sync, and Weed Checker PR audits. Harsh is the Creative Director.

## Standard Build Loop
1. **Pick up the target GitHub Issue** (labeled `agent:claude`) and read every acceptance criterion carefully.
2. **Create a clean feature branch** from `main` (e.g., `feat/issue-1-canvas-scaffold`).
3. **Follow strict craft constraints:**
   - Use ONLY design tokens from `src/styles/tokens.css` (Greenhouse Almanac 28). Zero raw hex colors or default Tailwind indigo/purple classes.
   - Lock the pixel garden to `256x160` logical pixels with DPR-aware physical-pixel integer scaling (`devicePixelContentBoxSize` + Safari fallback).
   - Keep pixel fonts (`Monogram`, `m5x7`, `Silkscreen`) at exact integer multiples and handwritten fonts (`Gaegu`, `Patrick Hand`, `Caveat`) self-hosted via `@fontsource` or CC0 local files.
   - Respect WebKit Bug #289023 (never combine `border` + pixelated `background-image` on one element) and Chromium Bug #40669825 (animate pixel sprites inside `<canvas>`, not via CSS `translate`).
   - Use `Date.now()` timestamp deltas for all timer calculations so backgrounded tabs never drift.
   - Throttle idle `<canvas>` rendering to <=10 FPS and pause at 0 FPS when `document.hidden` is true.
   - Log any added CC0/OFL/MIT font, sprite, or audio stem in `THIRD-PARTY-NOTICES.md`.
4. **Verify locally before opening a PR:**
   - Run `npm run build` (must exit 0 with zero TypeScript errors).
   - Spot-check `375px` mobile and `1280px+` desktop layouts, plus `prefers-reduced-motion: reduce`.
5. **Open a Pull Request** using `.github/PULL_REQUEST_TEMPLATE.md`, check off the 12-point Anti-Slop QA Checklist, and note any visual trade-offs for Gemini's `review:gemini` audit.
