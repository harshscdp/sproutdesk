# SproutDesk — Cozy 16-Bit Design System ("Greenhouse Almanac 28")

SproutDesk combines **classic 16-bit handheld pixel craft** (locked `16x16` tiles, hue-shifted color ramps, 9-slice RPG dialogue frames, clock lighting) with **warm paper almanac tactility** (cream notebook surfaces, handwritten SIL OFL notes, Polaroid session cards).

---

## 1. Master Color Tokens (`tokens.css`)

Never use pure `#000000` ink, sterile `#FFFFFF` surfaces, or Tailwind purple/indigo defaults. All UI pairs below clear WCAG 2.1 AA (>=4.5:1), with primary reading & RPG dialogue pairs clearing AAA (>=7.0:1).

```css
:root {
  /* Core Day Surfaces & Ink */
  --sd-paper: #FBF5E6;           /* Sunlit cream paper canvas & Polaroid mat */
  --sd-linen: #E9E0CC;           /* Almanac drawer & warm secondary surface */
  --sd-parchment-edge: #D4C5A9;  /* Subtle hairline dividers & frame bevels */
  --sd-ink: #232634;             /* Deep cool slate-indigo ink (13.81:1 AAA on paper) */
  --sd-ink-muted: #52586B;       /* Secondary captions & inactive tabs (AA+) */

  /* Time-of-Day UI Surfaces */
  --sd-dusk-surface: #F5DFC2;    /* Golden Dusk (17:00-19:59) card surface */
  --sd-dusk-ink: #3D2632;        /* Plum-brown dusk ink (10.66:1 AAA on dusk) */
  --sd-twilight-bg: #1E2438;     /* Twilight Greenhouse (20:00-05:59) canvas/UI */

  /* Foliage Ramp (Hue-shifted: Cool Teal Shadow -> Warm Chartreuse Highlight) */
  --sd-leaf-shadow: #1E4D54;     /* ~182deg cool teal shadow */
  --sd-leaf-deep: #2F6F5E;       /* Deep greenhouse leaf */
  --sd-leaf-mid: #4F9D69;        /* Primary basil foliage & primary CTA */
  --sd-leaf-bright: #8AC972;     /* Sunlit mid-highlight */
  --sd-leaf-tip: #DCEB7A;        /* ~71deg warm chartreuse sun-tip */

  /* Soil & Terracotta Ramp (Plum-Brown Shadow -> Peach-Clay Highlight) */
  --sd-soil-shadow: #3D2632;     /* Deepest moist shadow / pot base */
  --sd-soil-moist: #6A3B3D;      /* Freshly watered dark loam */
  --sd-soil-dry: #CC7D58;        /* Warm dry terracotta loam */
  --sd-soil-clay: #EAB184;       /* Sunlit terracotta rim highlight */
  --sd-mulch-gold: #E6B04A;      /* Resting/mulch straw accent */

  /* Sky, Dew & Bloom Accents */
  --sd-dew-mist: #B3DDD9;        /* Water droplets, morning mist, Twilight mint (10.45:1 AAA on twilight) */
  --sd-sunflower: #F6D97A;       /* Bloom sparkle, firefly gold (11.08:1 AAA on twilight) */
  --sd-petal-rose: #D96B78;      /* Warm blossom accent */
  --sd-petal-blush: #F4B5B0;     /* Soft petal highlight */
  --sd-berry-deep: #8C3B58;      /* Deep berry / cloche latch accent */
}
```

### Clock-Synced Lighting Schedule (with Manual Override)
- **Morning (06:00-09:59):** Day Paper (`#FBF5E6`) + subtle `#B3DDD9` morning-mist wash on canvas.
- **Day (10:00-16:59):** Crisp sunlit Greenhouse Day Paper (`#FBF5E6` / `#E9E0CC`).
- **Golden Dusk (17:00-19:59):** Warm Amber Parchment (`#F5DFC2`) with `#3D2632` ink.
- **Twilight (20:00-05:59):** Deep Indigo Navy (`#1E2438`) with `#FBF5E6` text, `#B3DDD9` dew highlights, and `#F6D97A` fireflies. After `00:00`, toggle the potting-bench lantern off with a quiet dialogue note: *"The garden is resting—you can rest too."*

---

## 2. Typography Stack (100% Commercial-Safe Open Licenses)

Never load `OMORI-GAME*.ttf` or fall back to Inter/Roboto.

| Role | Font Family | License | Sizing Rule |
| :--- | :--- | :--- | :--- |
| RPG Dialogue & Countdown Timer | **Monogram** (datagoblin) | CC0 1.0 | Integer multiples (`24px`, `36px`, `48px`); fixed width prevents timer digit jitter |
| Compact HUD Labels & Counts | **m5x7** (Daniel Linssen) | CC0 1.0 | Crisp integer multiples (`16px`, `32px`); verify at 1x |
| Micro All-Caps Status Pills | **Silkscreen** (`@fontsource/silkscreen`) | SIL OFL 1.1 | Multiples of `8px` (`16px`); short 1-3 word tags (`WATERED`, `BLOOM`) only |
| Polaroid Captions & Cozy Greetings | **Gaegu** (`@fontsource/gaegu`) | SIL OFL 1.1 | `20px-24px`, `line-height: 1.45`, max ~52ch line width |
| Multi-line Task Checklists | **Patrick Hand** (`@fontsource/patrick-hand`) | SIL OFL 1.1 | `18px-20px` for comfortable long-list legibility |
| Polaroid Date Stamps | **Caveat** (`@fontsource-variable/caveat`) | SIL OFL 1.1 | `20px-26px` margin/date annotations |

---

## 3. Pixel Grid, Sprites & Physical-Pixel Integer Scaling

- **Logical Canvas:** `256x160` (`16x10` tiles at `16x16` px), framed in a wooden/paper greenhouse bezel.
- **Sprite Dimensions:**
  - Terrain tiles, soil plots, watering can, and UI icons: strictly `16x16` px.
  - Hero botanical plants: `16x24` px anchored on a `16x16` soil tile (8px vertical headroom for lush blooms).
  - Growth states per species: `Planted` -> `Sprouted` -> `Taller` -> `Flowering` -> `Bloomed` (+ gentle 2-frame breeze sway at maturity).
  - Soil states: Dry loam (`#CC7D58`), Watered moist loam (`#6A3B3D` + `#B3DDD9` dew), Resting/Mulch (`#E6B04A` accents).
- **Physical-Pixel Integer Scaling (Zero Mixels at 125%/150%/262.5% DPR):**
  1. Observe container with `ResizeObserver({ box: 'device-pixel-content-box' })` (fallback to `Math.floor(rect * window.devicePixelRatio)` for Safari/iOS).
  2. Compute `K = Math.max(1, Math.min(Math.floor(W_phys / 256), Math.floor(H_phys / 160)))`.
  3. Set `canvas.width = 256 * K`, `canvas.height = 160 * K`, `canvas.style.width = `${(256 * K) / dpr}px``, `canvas.style.height = `${(160 * K) / dpr}px``, and `ctx.imageSmoothingEnabled = false`.

### Browser Compositor Workarounds
- **WebKit Bug #289023:** Never apply CSS `border` to an element that also uses a pixelated CSS `background-image`.
- **Chromium Bug #40669825:** Never animate scaled pixelated DOM sprites with CSS `transform: translate(...)`; render animated sprites inside `<canvas>`.

---

## 4. 9-Slice RPG Dialogue Bar & Battery-Safe Motion

- **9-Slice Frame:** Slice a `24x24` pixel PNG (`8px` corners + `8px` rails) rendered at exact `2x` (`border-image-width: 16px`, `border-image-slice: 8`, `image-rendering: pixelated`). Offer 4 unlockable frame skins (*Cedar Wood*, *Pressed Ivory*, *Moss Tile*, *Starlight Slate*).
- **Battery-Safe Animation:**
  - Canvas idle loop throttled to `<=10 FPS` (`now - last >= 100ms`); burst to `24-30 FPS` only during 1-second watering/bloom moments; `0 FPS` when `document.hidden === true`.
  - Line boil: NEVER use animated SVG `<feTurbulence>`. Use 3-frame hand-sketched sprite strips at `5-6 FPS` (`steps(3, end)`) strictly on small Almanac stamps.
  - Honor `prefers-reduced-motion: reduce` + an in-app "Still Sketchbook" toggle, keeping `transition-duration: 0.01ms !important` so `transitionend` listeners still fire.

---

## 5. Gapless Web Audio Architecture

- Single `AudioContext` unlocked on first click/tap, routed into a master `DynamicsCompressorNode` before `destination`.
- **Never loop MP3 files** (encoder/decoder silence padding). Use WAV/OGG or pre-baked 4-second stereo pink-noise `AudioBuffer` (7-pole MusicDSP filter + 300ms tail-to-head crossfade) routed through warm `BiquadFilterNode` filters.
- Transition stems via equal-power `GainNode.gain.setValueCurveAtTime()` (`cos(pi*t/2)` / `sin(pi*t/2)`).
- Keep UI blips (`ZzFX` / CC0) 12-18 dB beneath ambient beds with ±30 cent `detune` jitter on water droplets; trigger a gentle pentatonic music-box/celesta chime on bloom.

---

## 6. Mandatory 12-Point Anti-Slop & Craft QA Gate

Every PR must pass all 12 checks before merge:
1. Zero mixels at 100%, 125%, 150% OS zoom & 110% browser zoom
2. Zero WebKit #289023 (`border` + pixelated `background-image`) or Chromium #40669825 (CSS-translated pixel sprites)
3. All sprites locked to Greenhouse Almanac 28, `16x16`/`16x24` grid, top-left light, zero pillow shading
4. Pixel fonts snapped to integer multiples; zero Inter/Roboto fallback
5. Slop Score zeroed (no indigo/purple gradients, no glass blobs, no 3-card grid, no left accent stripes, no emoji nav icons)
6. WCAG 2.1 AA/AAA verified across Day, Dusk, and Twilight modes
7. 9-slice RPG dialogue box holds crisp corners from `375px` to `1440px+`
8. Idle canvas `<=10 FPS`, zero continuous `feTurbulence`, `0%` draw when hidden
9. `prefers-reduced-motion: reduce` freezes boil cleanly while keeping `0.01ms` transitions
10. Zero MP3 loop gaps, zero gain-snap clicks, zero audio clipping
11. IP & trade-dress clean (zero franchise fonts, cursors, names, or audio rips)
12. `THIRD-PARTY-NOTICES.md` updated with per-file verified CC0/OFL/MIT licenses
