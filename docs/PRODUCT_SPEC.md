# SproutDesk Product Specification (v1.0)

Status: Step 1 Synced Spec (Dec 25, 2026)
Target Launch: Jan 7, 2027 (14-Day Sprint)
Target Audience: Desktop students (global and Indian JEE/NEET/UPSC/college learners), neurodivergent and ADHD focusers escaping streak-shame apps, and cozy desk workers tired of subscription timers.

Note: SproutDesk is a productivity and focus companion, not a medical or clinical ADHD treatment.

## 1. Core Product Vows

1. **Zero forced login, zero tracking:** Every Free Forever feature works immediately on first visit with zero account creation and zero personal data collection.
2. **No dying plants, no punitive streaks:** Pausing, switching tabs, or ending early lowers a warm glass cloche over the sweet basil ("Resting safely") and records partial minutes honestly. Consistency is tracked via a forgiving **Weekly Rhythm Ring** (e.g., 4 active days per week) rather than a zero-out streak counter.
3. **Trademark hygiene:** Never use "Pomodoro" in product names, presets, routes, or metadata. Core modes are **Focus Sprint** and **Gentle Flow**.
4. **Offline-first local ownership:** All tasks, sessions, and herb journal entries live in browser `IndexedDB` with permanently free 1-click `.sproutdesk.json` backup and restore.

## 2. Functional Requirements

### A. Dual Focus Engine (Web Worker Wall-Clock Precision)

* **Focus Sprint (Fixed Countdown):** Presets for `15/5` (low-friction micro-start), `25/5` (classic sprint), `45/10`, `50/10` (deep study block), `52/17`, and Custom (`5-180m`). Includes a one-tap **`+5 min` Landing Pad** at timer completion so users mid-sentence can finish cleanly without losing their log. Never auto-start breaks without user consent.
* **Gentle Flow (Open-Ended Flowtime):** Count-up stopwatch for coding, math, writing, and hyperfocus. When stopped, suggests a proportional break (`<25m -> 5m`, `25-50m -> 8m`, `50-90m -> 10m`, `90m+ -> 15m`), offers an optional gentle hyperfocus nudge (e.g., at 90 min), and accepts an optional one-line pause note ("Why I stopped + next tiny step").
* **Zero Background Drift:** A dedicated Web Worker (`timer.worker.js`, 500 ms tick) drives heartbeats while remaining time is always derived from `targetEndTimestamp - Date.now()`.

### B. Sweet Basil Growth and Dewdrop Break Loop

* **Four Botanical Growth Stages:** `Planted` (0-24%, moist terracotta soil) -> `Sprouted` (25-59%, twin cotyledons) -> `Bushy Basil` (60-99%, layered sweet basil leaves) -> `Flowering` (100%, full sunlit bloom saved to the Desk Shelf).
* **Glass Cloche Pause:** Pausing lowers a translucent pixel glass dome over the pot and pauses leaf sway.
* **Dewdrop Break Loop:** Completing a block condenses **Dewdrops** spendable during the rest break to mist the pot (wet vs. dry soil visual cue), press a specimen into the local Field Sketchbook, or arrange windowsill trinkets—giving users a calm break ritual instead of opening social feeds.
* **Starter Free Biome:** Sunlit Windowsill (sweet basil + 5-row OKLab Day/Dusk/Blue Hour/Night/Dawn cycle).
* **Lifetime Pro Biomes (Private R2):** 5+ extra handcrafted pixel biomes (Rainy Tea Room, Night Terrace, Autumn Conservatory, etc.), rare weather/time-of-day heirloom herb discoveries, multi-month consistency heatmaps, subject/tag charts, and custom ambient presets.

### C. Unlimited Desk Notes and Starter Intentions

* Unlimited browser-local tasks and color-coded subject tags (e.g., `CS`, `Math`, `PYQs`, `Writing`, `Music`) stored in `IndexedDB`.
* Pre-populated 1-tap starter intentions on first load ("Read 1 chapter", "Solve 10 PYQs", "Clear 5 emails") to eliminate blank-canvas executive friction; clicking starts a block immediately.
* Free 12-hour / 24-hour clock toggle.

### D. Three-Tier Progressive Picture-in-Picture Cascade

1. **Tier 1 (Chrome 116+, Edge 116+, Opera 115+, Firefox Desktop 151+):** `window.documentPictureInPicture.requestWindow()` rendering an interactive floating mini-sill with Play/Pause and Cloche controls.
2. **Tier 2 (Safari macOS 13.1+ / iOS 13.4+, Chrome Android 105+):** Offscreen `canvas.captureStream()` piped into a minimally mounted `<video>` (`16x9px`, `opacity: 0.01`, `pointer-events: none`, `muted`, `playsInline`) driven by the Web Worker heartbeat so tab switching never freezes the floating timer. Feature-detect cleanly because standalone Safari Home Screen web apps may report PiP unavailable.
3. **Tier 3 (Universal Floor):** Live `document.title` countdown (`[24:15] SproutDesk`) + dynamic `16x16` pixel favicon.

### E. Safari 7-Day ITP Storage Defense

Safari deletes all script-writable storage (`IndexedDB`, `localStorage`, Cache API, OPFS) after 7 days of browser use without site interaction, even when `navigator.storage.persist()` is requested. SproutDesk defends user gardens with three layers:

1. Request `navigator.storage.persist()` after the first bloomed plant (guards Chromium/Firefox quota eviction).
2. Keep 1-click `.sproutdesk.json` export/import permanently free with a calm monthly backup reminder.
3. Ship a complete PWA Manifest + opaque `180x180` `apple-touch-icon` and show a Safari-only prompt after 3 completed sessions advising users to export a snapshot first and then Add to Home Screen / Dock (the only Safari storage mode exempt from the 7-day wipe).

## 3. Client-Side Data Schema (`IndexedDB`)

```ts
export interface FocusSession {
  id: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  mode: 'focus_sprint' | 'gentle_flow';
  presetLabel: string;
  status: 'bloomed' | 'rested_early';
  dewdropsEarned: number;
  biomeId: string;
  taskId?: string;
  tag?: string;
  pauseNote?: string;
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
  weeklyGoalDays: number;
  soundVolumes: Record<string, number>;
  reducedMotion: boolean;
  proLicenseKey?: string;
  proInstanceId?: string;
  proVerifiedAt?: number;
}
```

## 4. Required Static Legal and Trust Routes

* `/privacy` (plain-language DPDP-ready notice: zero accounts, zero tracking, 100% browser-local storage)
* `/terms` (Lifetime Pro license scope and acceptable use)
* `/refunds` (14-day no-questions-asked refund policy)
* `/contact` (direct founder support email and response window)
* Visible public Pricing modal/section matching Dodo Payments dashboard before checkout review.

## 5. Planned v1.1 Cozy Social Layer (Zero Moderation)

* Link a free **SproutDesk Greenhouse Discord** inside the app so community discussions and moderation live off-stack at zero cost.
* Add **16-bit Garden Postcard PNG** exports for organic sharing.
* Post-v1.0: explore silent pixel body-doubling windowsills (shared live growth with zero text DMs) and preset "Water a Friend's Basil" links.
