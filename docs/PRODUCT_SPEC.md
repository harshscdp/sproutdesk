# 📋 SproutDesk — Product Requirements Document (v1.0)

**Status:** Day 1 Locked Spec (Dec 25, 2026)  
**Target Launch:** Jan 7, 2027 (14-Day Sprint)  
**Target Users:** Students (global + Indian college/UPSC/JEE/NEET), ADHD/neurodivergent focusers, and cozy desktop workers escaping subscription timers.

---

## 1. Core Value Proposition

Displaced users from Forest (subscription shift), Focus Friend (mobile-only), LifeAt (laggy streaming backgrounds), and Flocus (3-task free cap & paywalls) want a **fast, calm, browser-native focus companion** that feels handcrafted, respects privacy, never kills their plants for taking a break, and charges **once** for extra biomes and analytics.

---

## 2. Functional Requirements (v1.0 MVP)

### A. Precision Focus Timer Engine
- **Presets:**
  - `Pomodoro` — 25 min focus / 5 min break
  - `Deep Block` — 50 min focus / 10 min break *(signature preset for university study blocks)*
  - `52 / 17` — 52 min focus / 17 min break
  - `Custom` — user-defined 5–180 min focus & 1–60 min break
  - `Stopwatch (Count-Up)` — open-ended flow sessions that grow a sprout every 25 min milestone
- **Tab-Sleep Proofing:** Store `startedAt` and `elapsedMs` timestamps; compute remaining time from `Date.now()` so backgrounded browser tabs never drift.
- **Non-Punishing Pause:** Clicking **Pause** lowers a translucent SVG glass cloche over the sprout with gentle copy (*"Tucked under the glass — pick back up whenever you're ready"*). Ending early saves partial minutes honestly without a withered/dead plant graphic.
- **Clock & Floating Mode:**
  - Instant `12h / 24h` desktop clock toggle (Free Forever — never gated).
  - **Document Picture-in-Picture** mini-timer button (graceful fallback: live countdown in `document.title` tab label).

### B. Botanical Growth & Garden Shelf
- **4 Growth Stages per Session:**
  1. `0%–24%`: **Seed** (tucked in warm terracotta soil)
  2. `25%–59%`: **Sprout** (two tiny fresh basil leaves)
  3. `60%–99%`: **Bud** (tall stem with a cozy bud swaying gently)
  4. `100%`: **Full Bloom** (radiant flower + soft sparkle + saved to your Desk Shelf)
- **Starter Free Biome (`Sunlit Greenhouse`):** 3 cozy starter plants (Sweet Basil, Little Sunflower, Soft Clover).
- **Pro Biomes (Lifetime Unlock):** Rainy Conservatory, Midnight Firefly, Paper Sketchbook, Pixel Meadow, Autumn Terrarium + Rare Collectible Flower Album.

### C. Unlimited Local Tasks & Subject Tags
- Add, check off, reorder, and delete unlimited tasks stored in `IndexedDB`.
- Pin **1 Active Task** directly beneath the timer so focus sessions auto-tag to that task/subject.
- Color-coded subject/project tags (e.g., `CS`, `Math`, `Deep Work`, `Music`, `Reading`).

### D. Local Ambient Soundscape Mixer (Web Audio API)
- **Free Base Layers:** Soft Rain, Greenhouse Breeze, Gentle Wooden Chime (end-of-session bell).
- **Pro Extras:** Crackling Hearth, Night Crickets, Lo-Fi Vinyl Dust, custom mix presets, and optional YouTube/lofi link embed drawer.
- Audio only initializes after explicit user interaction (respecting browser autoplay policies) with smooth fade-in/fade-out gains.

### E. Focus Log, Analytics & Backups
- **Free Forever:** 7-day daily summary + basic JSON export.
- **Lifetime Pro:** Full calendar heatmap, multi-month trends, subject/tag breakdown pie/bar charts, total Deep Blocks completed, and full JSON snapshot import/restore.

---

## 3. Client-Side Data Model (`IndexedDB`)

```ts
export interface FocusSession {
  id: string;
  startedAt: number;       // Unix ms
  endedAt: number;         // Unix ms
  durationSec: number;
  mode: 'pomodoro' | 'deep50' | '52_17' | 'custom' | 'stopwatch';
  status: 'bloomed' | 'rested_early';
  plantType: string;
  biomeId: string;
  taskId?: string;
  tag?: string;
}

export interface DeskTask {
  id: string;
  title: string;
  tag?: string;
  completed: boolean;
  completedBlocks: number;
  createdAt: number;
  order: number;
}

export interface UserSettings {
  clockFormat: '12h' | '24h';
  activeBiomeId: string;
  soundVolumes: Record<string, number>;
  reducedMotion: boolean;
  proLicenseKey?: string;
  proVerifiedAt?: number;
}
```

---

## 4. Required Static Legal & Trust Routes (Pre-KYC)
- `/privacy` — Plain-English guarantee: 100% client-side storage, zero file uploads, zero ad trackers.
- `/terms` — Clear lifetime license terms & acceptable use.
- `/refunds` — Transparent 14-day no-questions-asked refund promise.
- `/contact` — Direct founder support email & response window.
