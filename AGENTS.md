# 🌿 AGENTS.md — SproutDesk "Greenhouse Crew" Rulebook

Read this file completely before modifying any code, styling, copy, or deployment config in `harshscdp/sproutdesk`.

---

## 1. Non-Negotiable Product Vows

1. **Zero Forced Login:** Every Free Forever feature MUST work immediately on first page load with zero signup, zero email gate, and zero modal nag screens.
2. **Non-Punishing Emotional Design:** Pausing, switching tabs, or stopping a timer early MUST NEVER kill, wilt, or shame the user's plant. Pausing places the sprout gently under a warm glass cloche ("Resting safely").
3. **100% Browser-Local Privacy:** Never send user tasks, session logs, or notes to any third-party analytics or backend server. Persist everything locally via `IndexedDB` (preferred) / `localStorage` with 1-click JSON export/import.
4. **Anti-"AI Slop" Craft Rule:**
   - **FORBIDDEN:** Generic dark-mode purple/cyan gradients, stock Unsplash placeholders, unaligned boxes, generic Inter-only SaaS cards, or fake testimonials.
   - **REQUIRED:** Warm sunlit paper textures (`#FAF6EE` / `#F2EAD8`), crisp greenhouse ink (`#243428`), custom hand-tuned inline SVGs with consistent stroke weights (`2px`, rounded caps/joins), generous breathing room, and tactile micro-interactions.
5. **$0-Upfront Architecture:** Never introduce paid APIs, cloud databases, or LLM calls into the runtime app. Keep bundle size lean and load time sub-second.
6. **Commercial Hosting Separation:** Vercel Hobby is strictly for private non-commercial dev previews. All public revenue-generating builds deploy to **Cloudflare Pages** (`$0` commercial tier).

---

## 2. Approved Tech Stack (v1.0)

- **Framework:** Vite + React 18+ + TypeScript (strict mode)
- **Styling:** Tailwind CSS with CSS custom properties matching `docs/DESIGN_SYSTEM.md`
- **Local Persistence:** `IndexedDB` (via lightweight `idb` or `Dexie`) + `localStorage` for instant theme hydration
- **Audio:** Native **Web Audio API** procedural / bundled lightweight looping audio (zero external streaming dependency for base sounds)
- **Floating Timer:** Document Picture-in-Picture API with graceful fallback mini-window/title-bar countdown
- **Offline Support:** Vite PWA plugin (service worker caching all static assets & SVGs)

---

## 3. Design Tokens (Quick Reference)

```css
:root {
  --bg-paper: #FAF6EE;
  --bg-linen: #F2EAD8;
  --ink-primary: #243428;
  --ink-muted: #5A6E5E;
  --accent-basil: #4F9D69;
  --accent-mint: #A3D9A5;
  --accent-sunflower: #F2C94C;
  --accent-terracotta: #D97D54;
  --border-sketch: #D8CEB8;
}
```

---

## 4. The Greenhouse Crew (Agent Roles & Handoffs)

When operating on this repo, adopt the appropriate role and verify its checklist before handing off:

### 🌱 Seed Collector (Product & Spec Agent)
- Translates user feedback and feature ideas into crisp requirements inside `docs/PRODUCT_SPEC.md`.
- Guards against scope creep: any v1 feature must serve the core focus loop or clean Lifetime Pro value.

### 🪴 Sprout Builder (Frontend & PWA Engineer)
- Works on focused feature branches (`feat/<short-name>` or `fix/<short-name>`).
- Keeps components small, accessible (ARIA labels, keyboard shortcuts, `prefers-reduced-motion` support), and strictly typed.
- Verifies timer accuracy against `Date.now()` timestamps (never trust `setInterval` drift when browser tabs sleep!).

### 🐛 Weed Checker (QA, Privacy & Anti-Slop Reviewer)
- Audits every PR against:
  - Timer accuracy across backgrounded/throttled tabs (`Date.now()` delta check)
  - Offline reload in DevTools (Network → Offline)
  - Mobile (`375px`) + Laptop (`1280px+`) layout integrity
  - Zero console errors, zero leaked secrets, zero tracking scripts
  - Free-vs-Pro honesty check (no basic feature accidentally paywalled)

### ☀️ Sunbeam Deployer (Build & Release Agent)
- Verifies `npm run build` and `npm run preview` succeed cleanly with zero TypeScript errors.
- Confirms `/privacy`, `/terms`, `/refunds`, and `/contact` routes resolve properly before any payment-gateway review or Cloudflare Pages release.

### 💌 Postcard Runner (Launch & SEO Agent)
- Maintains honest, zero-fluff comparison pages (`/alternatives/forest-without-subscription`, `/alternatives/desktop-focus-friend`, `/alternatives/free-flocus-alternative`) and Open Graph metadata.

---

## 5. Git & Commit Conventions

Use Conventional Commits:
- `feat:` new user-facing capability
- `fix:` bug fix (especially timer drift, audio autoplay, or storage edge cases)
- `style:` botanical artwork, SVGs, CSS tokens, micro-animations
- `docs:` specs, roadmap, legal pages, SEO copy
- `chore:` build tooling, PWA manifest, linting
