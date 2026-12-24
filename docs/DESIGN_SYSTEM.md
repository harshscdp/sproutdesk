# 🎨 SproutDesk — Design System ("Sunlit Paper Greenhouse")

Our goal: SproutDesk should feel like an **illustrated botanical notebook + warm desk plant**—never like a generic SaaS dashboard or "vibe-coded" AI template.

---

## 1. Color Palette

| Semantic Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas Background | `--bg-paper` | `#FAF6EE` | Main page backdrop (warm cream sketchbook paper) |
| Card Surface | `--bg-linen` | `#F2EAD8` | Timer card, task notebook, sound mixer drawer |
| Subtle Divider | `--border-sketch` | `#D8CEB8` | Hand-drawn feel 1.5px–2px borders |
| Primary Ink | `--ink-primary` | `#243428` | Headlines, timer digits, SVG outlines (high contrast) |
| Muted Moss | `--ink-muted` | `#5A6E5E` | Helper copy, timestamps, inactive tabs |
| Primary Botanical | `--accent-basil` | `#4F9D69` | Start Focus CTA, active leaves, checked tasks |
| Soft Sprout | `--accent-mint` | `#A3D9A5` | Progress bar fill, hover tints, badge backgrounds |
| Sunflower Glow | `--accent-sunflower` | `#F2C94C` | Bloom state highlights, Pro sunflower badge |
| Terracotta Warmth | `--accent-terracotta` | `#D97D54` | Planter pots, gentle "Paused under glass" indicator |

---

## 2. Typography Pairing

- **Display / Headings:** Warm rounded serif or cozy handwritten-inspired display font (e.g., `Fraunces` or `Quicksand` — self-hosted or subsetted for instant paint).
- **UI & Tasks:** Clean, friendly humanist sans (`Plus Jakarta Sans` or `Nunito`).
- **Timer Digits:** `tabular-nums` (`font-variant-numeric: tabular-nums`) so digits **never jitter horizontally** while ticking!

---

## 3. Illustration & SVG Guidelines

- **Consistent Stroke Weight:** All botanical illustrations, pots, watering cans, and icons share a unified `2px` stroke in `#243428` with `stroke-linecap="round"` and `stroke-linejoin="round"`.
- **Terracotta Pot Anchor:** Every plant grows out of the same signature rounded pot silhouette so transitions from **Seed → Sprout → Bud → Bloom** feel cohesive and joyful.
- **Cloche Pause State:** When paused, animate a soft arched glass dome (`opacity: 0.35`, subtle white highlight streak) gently settling over the pot.
- **Subtle Paper Grain:** Optional lightweight CSS SVG noise overlay at `2%–3%` opacity for tactile warmth without hurting FPS.

---

## 4. Motion & Accessibility Rules

- Gentle leaf sway (`3s–4s` slow ease-in-out) while timer runs; stillness when paused.
- Respect `@media (prefers-reduced-motion: reduce)` across all plant sways and bloom sparkles.
- Maintain WCAG AA contrast (`>= 4.5:1`) for all body text (`#243428` on `#FAF6EE` exceeds `12:1`).
- Full keyboard control: `Space` (Start/Pause), `R` (Reset with confirm), `M` (Mute ambient audio), `N` (New task).
