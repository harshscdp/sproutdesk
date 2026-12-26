# SproutDesk

A calm, local-first pixel windowsill focus timer for your browser. Tend a sweet-basil pot, switch between Focus Sprint, Gentle Flow, and optional breaks, and keep all session data on your device.

## Features

- **Web Worker timer engine**: Runs accurate drift-resistant countdowns and Gentle Flow elapsed tracking off the main thread, with optional auto-start breaks and a Skip break control.
- **16-bit windowsill canvas**: Features four monotonic basil growth stages, a curved glass cloche on pause, a resting monochrome pixel cat, a three-tier bookshelf, a moon lily bloom in Gentle Flow, and time-of-day sky lighting.
- **Procedural Web Audio soundscapes**: Synthesizes 12-second crossfaded rain (Open rain and Closed rain with glass-pane resonance), Warm hum (brown noise), soft desk taps, and a three-partial bell chime with zero external audio files.
- **Local-only persistence**: Stores preferences in localStorage and completed blocks in IndexedDB, with one-click JSON backup and restore.
- **Picture-in-Picture**: Supports floating a live canvas timer when available in the browser.

## Development

```bash
bun install
bun run typecheck
bun test
bun run build
```

## Deployment

SproutDesk is built as a static Vite bundle and deployed to Cloudflare Workers via Wrangler (`wrangler.jsonc`), including security headers in `public/_headers`.
