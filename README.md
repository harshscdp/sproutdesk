# SproutDesk

A cozy, offline-first, non-punishing 16-bit botanical focus workspace for desktop and mobile browsers. Zero forced logins. Zero subscriptions. Zero cloud tracking. One honest lifetime price for Pro extras.

---

## Craft Direction: Sketchbook Warmth + 16-Bit Handheld Discipline

SproutDesk blends two deliberate constraints rather than relying on generic web templates:

1. **Pixel Greenhouse Diorama (`256x160` logical canvas, `16x16` tile grid):** Locked 28-color hue-shifted master palette (*Greenhouse Almanac 28*), physical-pixel integer scaling (zero mixels at 125%/150% OS zoom), `16x24` five-stage botanical growth with visible moist/dry soil states, real-time clock lighting (Day / Golden Dusk / Twilight), and selectable 9-slice RPG dialogue frames.
2. **Warm Paper Almanac Layer:** Quiet sunlit cream paper (`#FBF5E6`) paired with deep cool slate-indigo ink (`#232634`), handwritten SIL OFL notes (`Gaegu` / `Patrick Hand`), and Polaroid-framed focus memory cards that celebrate completed blocks without punishing interruptions.

---

## Non-Negotiable Vows

- **Non-Punishing Pause:** Pausing or ending early never kills your plant. Your sprout rests quietly until you return.
- **100% Browser-Local & Offline-First:** Tasks, focus sessions, and settings stay in `IndexedDB` / `localStorage` on your device with 1-click JSON export/import.
- **Zero Login Wall:** Open the tab and plant a focus block in under 2 seconds.
- **$0-Upfront Architecture:** Zero runtime backend, zero LLM API burn, commercial production on Cloudflare Pages ($0 free tier).

---

## Repository Map

```text
sproutdesk/
├── AGENTS.md                        # Shared studio constitution (Gemini + Claude)
├── CLAUDE.md                        # Builder startup protocol for Claude Code / Claude
├── THIRD-PARTY-NOTICES.md           # Per-file CC0 / SIL OFL / MIT license ledger
├── docs/
│   ├── AGENT_WORKFLOW.md            # $0 Gemini (Architect/QA) + Claude (Builder) handoff guide
│   ├── DESIGN_SYSTEM.md             # Greenhouse Almanac 28 tokens, integer scaling & 12-point QA
│   ├── PRODUCT_SPEC.md              # v1.0 PRD, data schemas, Free vs. Lifetime Pro matrix
│   ├── USER_PAIN_POINTS.md          # Incumbent pain-mining research & honest SEO hooks
│   ├── ROADMAP_14_DAYS.md           # Day 1-14 build & launch sprint (Dec 25, 2026 - Jan 7, 2027)
│   └── MONETIZATION_AND_LAUNCH.md   # Cloudflare Pages, Dodo/Creem MoR & zero-ad distribution
└── .github/
    ├── PULL_REQUEST_TEMPLATE.md     # Mandatory 12-point Anti-Slop & Craft QA gate
    └── ISSUE_TEMPLATE/
        └── feature_seed.md          # Feature proposal template
```

## License

Code is licensed under the MIT License (`LICENSE`). Third-party fonts, CC0 sprites, and audio stems are tracked individually in `THIRD-PARTY-NOTICES.md`.
