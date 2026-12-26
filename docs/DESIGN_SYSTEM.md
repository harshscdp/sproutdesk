# SproutDesk Design System

SproutDesk is a 16-bit pixel sweet basil (*Ocimum basilicum*) windowsill diorama. Every visual choice is engineered to look unmistakably handmade, crisp on high-DPI displays, light on laptop batteries, and completely clear of third-party IP (zero OMORI, Nintendo/Pokemon, or non-commercial asset packs).

## 1. Pixel Canvas and Integer Scaling

* **Native virtual buffer:** `320x180` (16:9).
* **Integer physical pixel scaling:** Size the visible HTML5 canvas using `ResizeObserver` with `{ box: 'device-pixel-content-box' }` (falling back to `Math.round(cssSize * window.devicePixelRatio)`), select the largest whole integer multiplier (`3x`, `4x`, `6x`, `8x`, `12x`) that fits the container, lock `ctx.imageSmoothingEnabled = false` on every resize, and set CSS `image-rendering: pixelated`.
* **Battery discipline:** Throttle idle animations (gentle sweet basil sway, dust motes, raindrops) to **8 FPS** when visible and suspend `requestAnimationFrame` completely when `document.hidden` is `true` via the Page Visibility API (~96% fewer frames per 50-minute block compared to 60 FPS).
* **Authoring tools:** Author 100% original sprites in Pixelorama (MIT) and scene layouts in LDtk (MIT).

| Display Target (Physical Pixels) | Native `320x180` Scale | Backing Canvas Size |
| :--- | :--- | :--- |
| Budget Laptop (`1366x768`, 1x) | `4x` | `1280x720` |
| MacBook Air 13" (`1440x900`, 2x) | `4x` | `1280x720` |
| Full HD 1080p (`1920x1080`) | `6x` | `1920x1080` (exact fit) |
| QHD 1440p (`2560x1440`) | `8x` | `2560x1440` (exact fit) |
| 4K UHD (`3840x2160`) | `12x` | `3840x2160` (exact fit) |
| Mobile Portrait (`1170x2532`, 3x) | `3x` (top diorama card) | `960x540` |

## 2. Master 24-Color Hue-Shifted Palette ("Sunlit Greenhouse")

Reset Tailwind's default palette namespace (`@theme { --color-*: initial; }`) so generic indigo/purple defaults cannot compile. All six ramps shift cool-to-warm from shadow to highlight.

| Functional Ramp | Deep / Shadow | Midtone | Lit / Accent | Highlight / Ground |
| :--- | :--- | :--- | :--- | :--- |
| Ink and Paper | `ink_deep` `#232133` | `ink_muted` `#4C4B63` | `linen_mid` `#DDD3BE` | `paper_cream` `#FAF5E8` |
| Sweet Basil Foliage | `leaf_deep` `#234D4B` | `leaf_mid` `#3F845D` | `leaf_lit` `#7BBF6A` | `leaf_tip` `#C8E68C` |
| Terracotta and Soil | `soil_wet` `#472D32` | `soil_dry` `#7E4D44` | `pot_terra` `#C86D4B` | `pot_rim` `#EEAB7E` |
| Sunflower and Lamp Glow | `gold_shade` `#B56E2D` | `gold_mid` `#E8A63C` | `gold_bright` `#F7D460` | `lamp_glow` `#FFF6C7` |
| Blossom and Glass Cloche | `petal_shade` `#9B486B` | `petal_pink` `#E58EA0` | `glass_tint` `#93C6D6` | `glass_shine` `#DCF2F5` |
| Dusk and Twilight | `dusk_deep` `#2E355E` | `dusk_mid` `#5D6AA3` | `dusk_soft` `#A9B2DE` | `cloud_pure` `#FFFFFF` |

### WCAG 2.1 Accessible UI Button Tokens

Interactive controls use darkened botanical fills so all text pairings meet WCAG 2.1 AA (`>= 4.5:1`), with primary reading surfaces exceeding AAA (`>= 7:1`):

* Primary action button fill: `#2F6E49` with `#FFFFFF` text (6.09:1 AA)
* Pause / terracotta action button fill: `#9F4629` with `#FFFFFF` text (6.21:1 AA)
* Body text: `#232133` on `#FAF5E8` (> 14:1 AAA)

## 3. Five-Row OKLab Day-to-Night Color Lookup Table (LUT)

Never apply a dark gray overlay for night mode; gray overlays collapse chroma to under 45% and dim light sources along with soil. Pack the 24 master colors into a `24x5` uncompressed PNG LUT:

* **Row 0:** Sunlit Day
* **Row 1:** Dusk
* **Row 2:** Blue Hour (intermediate row preventing muddy orange-to-navy transitions)
* **Row 3:** Starlit Night (baseline non-emissive transform in OKLab: `L' = 0.13 + 0.47 * L`, `a' = 0.50 * a - 0.018`, `b' = 0.45 * b - 0.080`; hand-pick emissive lamp columns `lamp_glow -> #FFE694` and `gold_bright -> #F0B84C` so the desk lamp stays warmly lit)
* **Row 4:** Dawn

Assign subtle 1-to-4-step sky-offset palette indices to stars and moon pixels so they emerge automatically after Row 2 without extra sprite layers.

## 4. Typography (Crisp Pixel + Commercial-Safe Licenses)

Avoid blurry pixel fonts (`Pixelify Sans`, `DotGothic16`). Bundle only crisp, commercially clear fonts and include their full license files in `LICENSES/`:

* **Timer digits and display headers:** `Press Start 2P` (SIL OFL 1.1; exact 8px grid, render at `16/24/32/48px` with `font-variant-numeric: tabular-nums`) or `Monogram` (CC0; 5px monospace).
* **Interface labels and buttons:** `Pixeloid Sans` (SIL OFL 1.1; snap strictly to `9/18/36px`).
* **Handwritten herb journal and study notes:** `Gaegu` (SIL OFL 1.1).

## 5. Zero-Dependency Web Audio Specification

* Lazily create or resume `AudioContext` on the first real user pointer gesture (`pointerdown`).
* **Rain layer:** 4-second looping pink noise via Paul Kellet's 7-pole filter layered with ~220 short filtered droplet impacts per second.
* **Brown noise layer:** `1/f^2` slope, high-pass hard-cut at 25 Hz (removes speaker rumble) and low-pass filtered at 2.5 kHz.
* **Session end chime:** Three-partial bell (`523.25 Hz` decay 2.4s, `1318.5 Hz` decay 1.4s, `2093.0 Hz` decay 0.8s; 10 ms exponential attack from `0.0001`; call `.stop()` after decay so oscillator nodes garbage-collect).
* **Volume transitions:** Smooth every slider via `gain.setTargetAtTime(target, ctx.currentTime, 0.3)`.
* **Optional Pro ambience loops:** Serve Ogg Vorbis first; trim MP3 fallback `loopStart`/`loopEnd` 60 ms inside buffer and fold a 2-second equal-power crossfade (`head * sqrt(w) + tail * sqrt(1 - w)`).

## 6. GitHub README Pixel Art Pre-Scaling Rules

GitHub sanitizes `style="image-rendering: pixelated"` and renders desktop READMEs at ~830px–838px width. Export every README image using nearest-neighbor whole-integer scaling at or below 830px:

| Asset | Native Grid | Integer Scale | Export Size | Path |
| :--- | :--- | :--- | :--- | :--- |
| Light banner (Day) | `268x64` | `3x` | `804x192` | `docs/media/banner-day.png` |
| Dark banner (Starlit Night) | `268x64` | `3x` | `804x192` | `docs/media/banner-night.png` |
| Animated hero preview | `320x180` | `2x` | `640x360` | `docs/media/windowsill-preview.webp` |
| OKLab LUT strip | `240x60` | `3x` | `720x180` | `docs/media/oklab-lut-strip.png` |
| GitHub Social Preview | `320x160` | `4x` | `1280x640` | Uploaded in repo Settings |
