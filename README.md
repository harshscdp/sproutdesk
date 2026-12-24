# 🌱 SproutDesk

> **A cozy, offline-first, non-punishing botanical focus workspace for desktop & mobile browsers.**  
> Zero forced logins. Zero subscriptions. Zero cloud tracking. One honest lifetime price for Pro extras.

---

## ✨ Why SproutDesk Exists

Most focus timers punish you for being human—killing your plant if you pause—or lock basic tools like 24-hour clocks and unlimited tasks behind monthly subscriptions. **SproutDesk** is built like a sunlit paper notebook on your desk:

- **Non-Punishing Growth:** Pausing a focus block puts your sprout safely under a glass cloche—it *never* withers or dies.
- **100% Browser-Local & Offline-First:** Tasks, sessions, and settings live in your browser's `IndexedDB`. Works offline as a fast PWA with 1-click JSON backup/restore.
- **Zero Login Wall:** Open the tab and start focusing in under 2 seconds.
- **Honest One-Time Pricing:** Core focus studio is free forever. Optional Lifetime Pro ($15–$19 global / ₹299–₹499 India) unlocks extra handcrafted biomes, rare collectible flowers, full multi-month analytics, and custom soundscapes.

---

## 🎨 Aesthetic: "Sunlit Paper Greenhouse"

| Token | Hex | Role |
| :--- | :--- | :--- |
| Paper Cream | `#FAF6EE` | Main canvas background |
| Linen Card | `#F2EAD8` | Elevated notebook cards |
| Greenhouse Ink | `#243428` | Primary typography & crisp SVG linework |
| Moss Slate | `#5A6E5E` | Secondary labels & timestamps |
| Basil Leaf | `#4F9D69` | Primary buttons & active foliage |
| Sprout Mint | `#A3D9A5` | Soft highlights & progress fills |
| Sunflower Beam | `#F2C94C` | Focus glow & bloom sparkles |
| Terracotta Pot | `#D97D54` | Gently paused cloche state & warm planters |

---

## 📁 Repository Structure

```text
sproutdesk/
├── AGENTS.md                        # Master rulebook for AI coding agents ("Greenhouse Crew")
├── docs/
│   ├── PRODUCT_SPEC.md              # v1.0 PRD, data models, Free vs. Pro matrix
│   ├── DESIGN_SYSTEM.md             # Cozy botanical palette, typography, SVG & motion specs
│   ├── ROADMAP_14_DAYS.md           # Day 1–14 execution sprint (Dec 25, 2026 – Jan 7, 2027)
│   └── MONETIZATION_AND_LAUNCH.md   # $0 Cloudflare Pages deploy, MoR payments & organic launch
└── .github/
    └── ISSUE_TEMPLATE/
        └── feature_seed.md          # Structured issue template for planting new feature seeds
```

*(Next step: Day 3 scaffolds the `Vite + React + TypeScript + Tailwind` PWA inside `src/`.)*

---

## 🧭 Core Features (v1.0 Scope)

| Feature | Free Forever | Lifetime Pro (One-Time) |
| :--- | :---: | :---: |
| Pomodoro (25/5), Deep Block (50/10), 52/17, Custom & Stopwatch | ✅ | ✅ |
| Non-punishing Pause Mode (glass cloche) | ✅ | ✅ |
| Unlimited local tasks & subject tags | ✅ | ✅ |
| 12h / 24h clock + Picture-in-Picture floating timer | ✅ | ✅ |
| Base local Web Audio ambient mixer (rain, breeze, chime) | ✅ | ✅ |
| Sunlit Greenhouse biome (4-stage SVG sprout) | ✅ | ✅ |
| 7-day history + basic JSON export | ✅ | ✅ |
| 5+ handcrafted botanical biomes + rare flower album | — | ✅ |
| Multi-month heatmaps & subject/tag analytics | — | ✅ |
| Custom soundscape presets + YouTube/lofi embed slot | — | ✅ |
| Full backup/restore snapshots & companion sync | — | ✅ |

---

## 🛡️ Architecture & Hosting Rules

- **Client-side only:** No paid backend, no LLM API token burn, no user database.
- **Dev previews:** Vercel Hobby (non-commercial preview builds only).
- **Commercial production:** Cloudflare Pages ($0 free tier with commercial use allowed & unlimited bandwidth).
- **License verification:** Merchant of Record license keys (Dodo Payments / Creem) validated client-side and cached locally.

## 📄 License

MIT License — see `LICENSE` for details.
