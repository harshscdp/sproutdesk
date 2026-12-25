# SproutDesk

A quiet 16-bit pixel focus windowsill for your browser.
Grow sweet basil while you work. No accounts, no subscriptions, no dying plants.

[Open web app](https://sproutdesk.pages.dev) · [How it works](#how-it-works) · [Run locally](#run-locally) · [Free vs. Pro](#free-vs-pro)

<!-- Day 4 media swap once Pixelorama banners and WebP loop are exported at integer scale:
<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/banner-night.png">
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/banner-day.png">
    <img alt="SproutDesk: a 16-bit pixel sweet basil pot resting on a study windowsill" src="./docs/media/banner-day.png" width="804">
  </picture>
</div>
<p align="center"><img alt="SproutDesk sunlit windowsill timer with sweet basil in terracotta pot" src="./docs/media/windowsill-preview.webp" width="640"></p>
-->

I built SproutDesk because I got tired of focus apps either killing a virtual tree when real life interrupted me, locking basic stuff like 24-hour clocks and unlimited tasks behind a monthly subscription, or burning laptop battery streaming heavy background videos.

SproutDesk treats your browser tab like a sunlit study desk with a terracotta pot of sweet basil on the sill. Open it, pick a Focus Sprint or Gentle Flow block, and get to work. Everything stays on your device.

## How it works

* **Two focus modes, no guilt.** Use **Focus Sprint** for fixed countdown blocks (15, 25, 45, 50, or 52 minutes, plus a one-tap `+5 min` grace button if you are mid-sentence) or **Gentle Flow** for an open-ended stopwatch that suggests a proportional rest break when you stop.
* **Pause puts your basil under a glass cloche.** Step away to answer a call, stretch, or switch tabs and a warm glass cloche settles over the pot. Your plant rests safely and never withers.
* **Dewdrop break loop.** Finishing a block condenses Dewdrops you can spend during your break to mist your sweet basil, press a leaf into your local journal, or tidy up windowsill trinkets instead of doomscrolling.
* **16-bit pixel art that respects your battery.** The scene renders on a native `320x180` virtual grid scaled by whole physical pixels via `ResizeObserver`, throttled to 8 FPS when active and paused automatically when the tab is hidden.
* **Real day-to-night lighting.** Instead of slapping a muddy gray overlay over the canvas at night, a 5-row OKLab color lookup table shifts foliage, clay, and sky through Day, Dusk, Blue Hour, Starlit Night, and Dawn while keeping the desk lamp warm.
* **Local procedural audio.** Rain, soft brown noise, and a three-partial bell chime are synthesized on the fly with the Web Audio API. Zero streaming, zero ad tracking, works offline.
* **Offline-first and browser-local.** Tasks, focus logs, and garden state live in `IndexedDB` with 1-click JSON export and import. Because Safari clears browser storage after 7 inactive days, Safari visitors get a one-tap backup nudge and Home Screen install guide.

## Status

Currently in early active build (14-day v1.0 sprint starting Dec 25, 2026). Architecture and design specs live in [`docs/`](./docs); the Vite + React + TypeScript app scaffolds next inside `src/`.

## Run locally

Requires Node.js 20+ (LTS).

```bash
git clone https://github.com/harshscdp/sproutdesk.git
cd sproutdesk
npm install
npm run dev
```

Useful scripts once `src/` is scaffolded:

```bash
npm run typecheck   # strict TypeScript check
npm run lint        # ESLint
npm run test        # Vitest timer and storage unit tests
npm run build       # production PWA bundle for Cloudflare Pages
```

## How it is built

| Layer | Implementation |
| :--- | :--- |
| App shell | Vite, React 18+, strict TypeScript, Tailwind CSS |
| Pixel renderer | `320x180` HTML5 Canvas, integer `devicePixelContentBoxSize` scaling, 5-row OKLab LUT |
| Timer accuracy | Web Worker heartbeat synced to `Date.now()` wall-clock deltas |
| Floating timer | Document Picture-in-Picture (Chrome/Edge/Firefox 151+), canvas-stream Video PiP (Safari), tab-title fallback |
| Ambient audio | Native Web Audio API (Paul Kellet 7-pole pink noise rain, brown noise, 3-partial chime) |
| Storage | Local `IndexedDB` + JSON snapshot backup/restore (zero user accounts, zero tracking) |
| Hosting | Cloudflare Pages (static app) + Cloudflare Worker & private R2 (Pro pack delivery) |

## Free vs. Pro

The entire focus workspace is free forever with no ads and no account wall. An optional one-time **Lifetime Pro** purchase ($15 founding / $19 standard, localized INR pricing in India) supports ongoing development and unlocks extra handcrafted cosmetics and long-range stats.

| Included | Free Forever | Lifetime Pro (one-time) |
| :--- | :--- | :--- |
| Focus Sprint (15/25/45/50/52m + `+5m` grace) and Gentle Flow stopwatch | Included | Included |
| Glass cloche non-punishing pause and Dewdrop break loop | Included | Included |
| Unlimited local tasks, tags, 12h/24h clock, and Picture-in-Picture | Included | Included |
| Local Web Audio rain, brown noise, and end chime | Included | Included |
| Sunlit Windowsill biome (4-stage sweet basil) + 5-row day/night cycle | Included | Included |
| 7-day log + full 1-click JSON backup and restore | Included | Included |
| 5+ extra handcrafted pixel biomes and heirloom herb album | - | Included |
| Multi-month consistency heatmaps and tag breakdown | - | Included |
| Custom ambient mix presets | - | Included |

## Contributing and AI policy

Bug reports and focused pull requests are welcome once the core app lands. Please read [`AI_POLICY.md`](./AI_POLICY.md) before opening an issue or PR: using AI coding tools is fine as long as a human understands, tests, and explains every change in their own words.

## Credits and licenses

* **Code (`src/`, build scripts):** Licensed under the [MIT License](./LICENSE).
* **Original art, biomes, audio, and branding:** Copyright Harsh Parmar, All Rights Reserved. See [`ASSETS_LICENSE.md`](./ASSETS_LICENSE.md). Pro biome packs are delivered privately via Cloudflare R2 to license holders.
* **Pixel art and fonts:** Original sprites authored in [Pixelorama](https://github.com/Orama-Interactive/Pixelorama) (MIT) and [LDtk](https://github.com/deepnight/ldtk) (MIT). Typography uses [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) (SIL OFL 1.1), [Monogram](https://datagoblin.itch.io/monogram) (CC0), [Pixeloid Sans](https://ggbot.itch.io/pixeloid-font) (SIL OFL 1.1), and [Gaegu](https://fonts.google.com/specimen/Gaegu) (SIL OFL 1.1). License texts will live in `LICENSES/` alongside bundled fonts.
