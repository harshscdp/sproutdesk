## Summary
Closes #<issue-number>

Describe what you built and any visual or architectural decisions.

---

## 12-Point Anti-Slop & Craft QA Checklist (`docs/DESIGN_SYSTEM.md`)
- [ ] **1. Zero-Mixel Scaling:** Verified `256x160` canvas integer scaling at 100%, 125%, and 150% zoom (no uneven pixel stripes)
- [ ] **2. Cross-Browser Pixel Bugs:** Zero CSS `border` combined with pixelated `background-image` (WebKit #289023); zero CSS-translated scaled pixel DOM sprites (Chromium #40669825)
- [ ] **3. Palette & Grid Discipline:** Only Greenhouse Almanac 28 tokens (`tokens.css`), `16x16` tiles / `16x24` plants, top-left light, zero pillow shading
- [ ] **4. Native Pixel-Font Grid:** Pixel fonts snapped to integer multiples; zero Inter/Roboto fallback
- [ ] **5. Slop Score Zeroed:** Zero purple/indigo gradients, glass blobs, uniform 3-card grids, left card accent stripes, or emoji nav icons
- [ ] **6. WCAG 2.1 Contrast:** Verified >=4.5:1 AA (and >=7.0:1 AAA for primary reading/dialogue) across Day, Dusk, and Twilight modes
- [ ] **7. 9-Slice Frame Integrity:** RPG dialogue box corners stay crisp from `375px` to `1440px+`
- [ ] **8. Battery & Idle CPU:** Canvas idle loop throttled to <=10 FPS, zero continuous `feTurbulence`, 0 FPS when `document.hidden === true`
- [ ] **9. Reduced Motion:** `prefers-reduced-motion: reduce` freezes line boil cleanly and uses `0.01ms` transitions
- [ ] **10. Gapless Audio:** Zero MP3 loops, equal-power `setValueCurveAtTime` crossfades, master `DynamicsCompressorNode`
- [ ] **11. IP & Trade-Dress Clean:** Zero franchise fonts, cursors, names, or audio rips
- [ ] **12. License Ledger:** `THIRD-PARTY-NOTICES.md` updated for every added font, sprite, or audio asset

## Verification
- [ ] `npm run build` succeeds with zero TypeScript errors
- [ ] Tested locally on desktop (`1280px+`) and mobile (`375px`) viewports
