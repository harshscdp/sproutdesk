import { useEffect, useRef } from 'react';
import type { AmbientSoundKind } from '../audio/sproutAudio.ts';
import type { TimerStatus } from '../workers/timer.worker.ts';

export type SceneInteraction =
  | { kind: 'plant' }
  | { kind: 'hoodie'; worn: boolean }
  | { kind: 'cat' }
  | { kind: 'mug' }
  | { kind: 'lamp'; lampOn: boolean; isNight: boolean }
  | { kind: 'bookshelf' };

interface WindowsillCanvasProps {
  mode?: 'focus_sprint' | 'gentle_flow';
  status: TimerStatus;
  progress: number;
  paused: boolean;
  ambient?: AmbientSoundKind;
  darkMode?: boolean;
  onMeow?: () => void;
  onInteract?: (interaction: SceneInteraction) => void;
}

type DayPhase = 'morning' | 'afternoon' | 'dusk' | 'night';

interface ScenePalette {
  wall: string;
  wallShade: string;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  cloud: string;
  forestFar: string;
  forestMid: string;
  forestNear: string;
  frame: string;
  frameLight: string;
  sillTop: string;
  sillFront: string;
  desk: string;
  deskGrain: string;
  lampOn: boolean;
}

const WIDTH = 320;
const HEIGHT = 180;

const PALETTES: Record<DayPhase, ScenePalette> = {
  morning: {
    wall: '#EDE0C8',
    wallShade: '#DFCDAE',
    skyTop: '#8FB7C7',
    skyMid: '#C7D9D4',
    skyLow: '#F5D8B3',
    cloud: '#FFF8EB',
    forestFar: '#6C8F82',
    forestMid: '#486F5C',
    forestNear: '#2E523F',
    frame: '#6E4732',
    frameLight: '#946246',
    sillTop: '#C47C57',
    sillFront: '#8F5036',
    desk: '#3D2920',
    deskGrain: '#4F362B',
    lampOn: false
  },
  afternoon: {
    wall: '#E8D9BE',
    wallShade: '#D7C4A3',
    skyTop: '#76A5BE',
    skyMid: '#A9CBE0',
    skyLow: '#E6E9D8',
    cloud: '#FAF6EC',
    forestFar: '#5D8277',
    forestMid: '#3E6553',
    forestNear: '#264938',
    frame: '#66412D',
    frameLight: '#8B5B40',
    sillTop: '#B86B4B',
    sillFront: '#874B32',
    desk: '#35241C',
    deskGrain: '#473126',
    lampOn: false
  },
  dusk: {
    wall: '#4D3B3D',
    wallShade: '#3D2E31',
    skyTop: '#4A4366',
    skyMid: '#9B6572',
    skyLow: '#E5A173',
    cloud: '#F0BC92',
    forestFar: '#463D54',
    forestMid: '#313242',
    forestNear: '#1F232E',
    frame: '#3B251D',
    frameLight: '#5C3A2C',
    sillTop: '#96543A',
    sillFront: '#633424',
    desk: '#251813',
    deskGrain: '#33221B',
    lampOn: true
  },
  night: {
    wall: '#2B2224',
    wallShade: '#21191B',
    skyTop: '#1A1E33',
    skyMid: '#262D47',
    skyLow: '#363E59',
    cloud: '#46506E',
    forestFar: '#1D2736',
    forestMid: '#15202B',
    forestNear: '#0F171F',
    frame: '#2C1B15',
    frameLight: '#472D22',
    sillTop: '#7D4530',
    sillFront: '#4F2A1E',
    desk: '#1C130F',
    deskGrain: '#291C16',
    lampOn: true
  }
};

const STARS = [
  [44, 28],
  [68, 36],
  [92, 24],
  [124, 34],
  [148, 26],
  [164, 42],
  [54, 54],
  [114, 52],
  [156, 62]
] as const;

const EXTRA_STARS = [
  [34, 20],
  [58, 22],
  [80, 32],
  [104, 20],
  [132, 22],
  [168, 24],
  [38, 44],
  [76, 52],
  [102, 46],
  [136, 54],
  [162, 56],
  [86, 62]
] as const;

const RAIN_DROPS = [
  [38, 22, 9],
  [56, 44, 11],
  [74, 28, 8],
  [90, 56, 10],
  [110, 30, 9],
  [128, 48, 11],
  [144, 24, 8],
  [162, 52, 10],
  [48, 72, 9],
  [82, 82, 8],
  [120, 74, 10],
  [152, 80, 9]
] as const;

function getDayPhase(darkMode: boolean): DayPhase {
  if (darkMode) return 'night';
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  width: number,
  height: number,
  color: string
): void {
  ctx.fillStyle = color;
  const tiers = 3;
  for (let t = 0; t < tiers; t += 1) {
    const ratio = (t + 1) / tiers;
    const tierW = Math.max(4, Math.round(width * ratio));
    const tierH = Math.max(5, Math.round(height / tiers));
    const y = baseY - (tiers - t) * tierH;
    for (let row = 0; row < tierH; row += 1) {
      const span = Math.max(2, Math.round(((row + 1) / tierH) * tierW));
      ctx.fillRect(x - Math.floor(span / 2), y + row, span, 1);
    }
  }
}

function drawForestLandscape(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  ww: number,
  wh: number,
  pal: ScenePalette
): void {
  const groundY = wy + wh;

  // Far pine ridge
  const farXs = [36, 56, 76, 98, 120, 142, 164];
  farXs.forEach((x, idx) => {
    drawPineTree(ctx, x, groundY - 6, 16 + (idx % 2) * 4, 26 + (idx % 3) * 5, pal.forestFar);
  });

  // Mid pine treeline
  const midXs = [32, 50, 68, 88, 108, 128, 148, 168];
  midXs.forEach((x, idx) => {
    drawPineTree(ctx, x, groundY - 2, 18 + (idx % 2) * 4, 22 + ((idx + 1) % 3) * 4, pal.forestMid);
  });

  // Foreground forest floor & dark pine silhouettes
  ctx.fillStyle = pal.forestNear;
  ctx.fillRect(wx, groundY - 8, ww, 8);
  const nearXs = [42, 64, 86, 112, 136, 160];
  nearXs.forEach((x, idx) => {
    drawPineTree(ctx, x, groundY, 14 + (idx % 2) * 3, 14 + (idx % 2) * 4, pal.forestNear);
  });
}

function drawChair(ctx: CanvasRenderingContext2D, pal: ScenePalette, hoodieWorn: boolean): void {
  // Natural 16-bit spindle chair with palette-matched wood grain and soft hoodie drape
  const cx = 86;
  const cy = 114;

  // Grounding shadow
  ctx.fillStyle = 'rgba(20, 14, 12, 0.25)';
  ctx.fillRect(cx + 1, cy + 15, 40, 3);

  // Backrest posts & spindles (palette-matched so it never looks pasted on)
  ctx.fillStyle = pal.frame;
  ctx.fillRect(cx + 3, cy - 21, 3, 23);
  ctx.fillRect(cx + 36, cy - 21, 3, 23);
  ctx.fillRect(cx + 2, cy - 23, 38, 3);
  ctx.fillStyle = pal.frameLight;
  ctx.fillRect(cx + 3, cy - 23, 36, 1);

  for (const sx of [cx + 12, cx + 20, cx + 28]) {
    ctx.fillStyle = pal.frame;
    ctx.fillRect(sx, cy - 20, 2, 20);
    ctx.fillStyle = pal.frameLight;
    ctx.fillRect(sx, cy - 20, 1, 18);
  }

  if (!hoodieWorn) {
    // Soft heather-grey hoodie draped naturally over the left shoulder/rail
    ctx.fillStyle = '#5B6068';
    ctx.fillRect(cx + 3, cy - 24, 16, 18);
    ctx.fillStyle = '#8C929C';
    ctx.fillRect(cx + 4, cy - 23, 14, 15);
    ctx.fillStyle = '#B4BAC4';
    ctx.fillRect(cx + 6, cy - 22, 9, 6);
    // Subtle hood fold + relaxed cuff resting near the seat edge
    ctx.fillStyle = '#6E747E';
    ctx.fillRect(cx + 11, cy - 19, 8, 10);
    ctx.fillStyle = '#7E848E';
    ctx.fillRect(cx + 4, cy - 6, 6, 8);
    ctx.fillStyle = '#9BA1AB';
    ctx.fillRect(cx + 5, cy, 10, 3);
  }

  // Matte charcoal/black cushioned seat with soft bevel
  ctx.fillStyle = '#1E1D22';
  ctx.fillRect(cx, cy + 1, 42, 6);
  ctx.fillStyle = '#2F2E36';
  ctx.fillRect(cx + 1, cy + 1, 40, 3);
  ctx.fillStyle = '#4B4954';
  ctx.fillRect(cx + 16, cy + 1, 20, 1);

  // Tapered chair legs
  ctx.fillStyle = pal.frame;
  ctx.fillRect(cx + 4, cy + 7, 3, 14);
  ctx.fillRect(cx + 35, cy + 7, 3, 14);
  ctx.fillStyle = pal.frameLight;
  ctx.fillRect(cx + 4, cy + 7, 1, 12);
  ctx.fillRect(cx + 35, cy + 7, 1, 12);
}

function drawBasilLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flip: 1 | -1
): void {
  const ox = Math.round(x);
  const oy = Math.round(y);
  ctx.fillStyle = '#24583A';
  ctx.fillRect(ox + (flip === 1 ? 0 : -7), oy + 1, 7, 4);
  ctx.fillStyle = '#2F6E49';
  ctx.fillRect(ox + (flip === 1 ? 1 : -8), oy, 7, 4);
  ctx.fillStyle = '#7EA368';
  ctx.fillRect(ox + (flip === 1 ? 2 : -6), oy, 4, 2);
}

function drawTerracottaPot(ctx: CanvasRenderingContext2D, waterBowl = false): void {
  // Compact pot tucked on the left side of the windowsill (x: 34..66)
  ctx.fillStyle = 'rgba(24, 15, 12, 0.22)';
  ctx.fillRect(35, 117, 31, 2);

  ctx.fillStyle = '#7A3824';
  ctx.fillRect(40, 103, 22, 14);
  ctx.fillStyle = '#B35D3E';
  ctx.fillRect(39, 102, 20, 15);
  ctx.fillStyle = '#CE7B59';
  ctx.fillRect(40, 103, 5, 13);

  // Thin cream band
  ctx.fillStyle = '#F3E5CE';
  ctx.fillRect(39, 109, 23, 2);

  // Rim & collar
  ctx.fillStyle = '#D98664';
  ctx.fillRect(36, 98, 28, 4);
  ctx.fillStyle = '#F2B896';
  ctx.fillRect(38, 99, 10, 1);

  if (waterBowl) {
    ctx.fillStyle = '#3C6E82';
    ctx.fillRect(39, 97, 22, 2);
    ctx.fillStyle = '#A7D7E8';
    ctx.fillRect(42, 97, 10, 1);
  } else {
    ctx.fillStyle = '#2A1D17';
    ctx.fillRect(39, 97, 22, 2);
  }
}

function drawBasilPlant(
  ctx: CanvasRenderingContext2D,
  stage: 0 | 1 | 2 | 3,
  sway: number
): void {
  drawTerracottaPot(ctx, false);

  const baseX = 50;
  const crownX = baseX + sway;
  const stemHeight = stage === 0 ? 7 : stage === 1 ? 12 : stage === 2 ? 17 : 21;

  ctx.fillStyle = '#24583A';
  ctx.fillRect(baseX - 1, 97 - stemHeight, 2, stemHeight);
  drawBasilLeaf(ctx, baseX - 1, 90, -1);
  drawBasilLeaf(ctx, baseX + 1, 89, 1);

  if (stage >= 1) {
    drawBasilLeaf(ctx, baseX - 2, 85, -1);
    drawBasilLeaf(ctx, baseX + 2, 84, 1);
  }

  if (stage >= 2) {
    drawBasilLeaf(ctx, crownX - 3, 79, -1);
    drawBasilLeaf(ctx, crownX + 3, 78, 1);
    ctx.fillStyle = '#2F6E49';
    ctx.fillRect(crownX - 4, 76, 8, 4);
  }

  if (stage >= 3) {
    ctx.fillStyle = '#FAF5E8';
    ctx.fillRect(crownX - 2, 73, 2, 2);
    ctx.fillRect(crownX + 1, 74, 2, 2);
    ctx.fillStyle = '#E9B96E';
    ctx.fillRect(crownX, 72, 2, 2);
  }
}

function drawPottedWaterLily(
  ctx: CanvasRenderingContext2D,
  progress: number,
  paused: boolean,
  reduceMotion: boolean,
  now: number,
  sway: number
): void {
  drawTerracottaPot(ctx, true);

  const bloom = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const pulse = paused || reduceMotion ? 0 : Math.round(Math.sin(now / 900) * 1);

  // Lilypad
  ctx.fillStyle = '#2A6347';
  ctx.fillRect(40, 94, 21, 3);
  ctx.fillStyle = '#A8D19A';
  ctx.fillRect(43, 94, 9, 1);

  const cx = 50 + sway;
  const cy = 90;
  const spread = bloom >= 0.75 ? 7 : bloom >= 0.35 ? 5 : 4;

  ctx.fillStyle = '#E8B4C4';
  ctx.fillRect(cx - spread, cy - 2, 4, 5);
  ctx.fillRect(cx + spread - 3, cy - 2, 4, 5);
  ctx.fillRect(cx - 3, cy - 7 - pulse, 6, 6);

  ctx.fillStyle = '#FFF6FA';
  ctx.fillRect(cx - 2, cy - 5 - pulse, 4, 5);
  ctx.fillStyle = '#F5CE6B';
  ctx.fillRect(cx - 1, cy - 6, 2, 2);
}

function drawCurvedCloche(ctx: CanvasRenderingContext2D): void {
  // Transparent glass cloche dome so the basil/water-lily stays visible while paused
  ctx.save();
  ctx.fillStyle = 'rgba(232, 222, 200, 0.14)';
  ctx.fillRect(48, 71, 4, 3);
  ctx.fillRect(40, 74, 20, 3);
  ctx.fillRect(36, 77, 28, 40);

  // Crisp glass rim & single highlight streak (no heavy opaque fill)
  ctx.fillStyle = 'rgba(247, 242, 228, 0.55)';
  ctx.fillRect(48, 71, 4, 2);
  ctx.fillRect(40, 74, 20, 2);
  ctx.fillRect(36, 77, 2, 40);
  ctx.fillRect(62, 77, 2, 40);
  ctx.fillRect(41, 79, 2, 28);
  ctx.restore();
}

export function WindowsillCanvas({
  mode = 'focus_sprint',
  status,
  progress,
  paused,
  ambient = 'off',
  darkMode = false,
  onMeow,
  onInteract
}: WindowsillCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rustleUntilRef = useRef<number>(0);
  const petUntilRef = useRef<number>(0);
  const sipUntilRef = useRef<number>(0);
  const bookUntilRef = useRef<number>(0);
  const hoodieWornRef = useRef<boolean>(false);
  const lampOffRef = useRef<boolean>(false);
  const stageRef = useRef<0 | 1 | 2 | 3>(0);
  const lastMeowCycleRef = useRef<number>(-1);
  const onMeowRef = useRef(onMeow);
  onMeowRef.current = onMeow;
  const onInteractRef = useRef(onInteract);
  onInteractRef.current = onInteract;
  const stateRef = useRef({ mode, status, progress, paused, ambient, darkMode });
  stateRef.current = { mode, status, progress, paused, ambient, darkMode };
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const clamped = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
    const rawStage: 0 | 1 | 2 | 3 =
      status === 'completed' || clamped >= 0.85
        ? 3
        : clamped >= 0.5
          ? 2
          : clamped >= 0.2
            ? 1
            : 0;
    if (status === 'idle' && clamped === 0) {
      stageRef.current = 0;
    } else if (rawStage > stageRef.current) {
      stageRef.current = rawStage;
    }
  }, [progress, status]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
    let reduceMotion = motionQuery?.matches ?? false;

    let rafId = 0;
    let lastDraw = 0;
    const intervalMs = 1000 / 8;

    const shouldAnimate = (now: number) => {
      const { status, paused, ambient } = stateRef.current;
      return (
        !reduceMotion &&
        ((status === 'running' && !paused) ||
          ambient !== 'off' ||
          now < rustleUntilRef.current ||
          now < petUntilRef.current ||
          now < sipUntilRef.current ||
          now < bookUntilRef.current)
      );
    };

    const renderFrame = (now: number) => {
      if (document.hidden) return;
      if (!reduceMotion && lastDraw > 0 && now - lastDraw < intervalMs) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDraw = now;
      const { mode, progress, paused, ambient, darkMode } = stateRef.current;

      const phase = getDayPhase(darkMode);
      const pal = PALETTES[phase];
      const lampLit = pal.lampOn && !lampOffRef.current;
      const stargaze = phase === 'night' && lampOffRef.current;

      // 1. Room wall + wainscoting
      ctx.fillStyle = stargaze ? '#181316' : pal.wall;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = stargaze ? '#120E11' : pal.wallShade;
      ctx.fillRect(0, 102, WIDTH, 16);

      // 2. Window recess & 3-band sky
      const wx = 26;
      const wy = 14;
      const ww = 152;
      const wh = 100;

      ctx.fillStyle = pal.frame;
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      ctx.fillStyle = pal.frameLight;
      ctx.fillRect(wx - 3, wy - 3, ww + 6, 2);

      const skyTop = stargaze ? '#070D1F' : pal.skyTop;
      const skyMid = stargaze ? '#101D3D' : pal.skyMid;
      const skyLow = stargaze ? '#1C2E59' : pal.skyLow;

      ctx.fillStyle = skyTop;
      ctx.fillRect(wx, wy, ww, 34);
      ctx.fillStyle = skyMid;
      ctx.fillRect(wx, wy + 34, ww, 34);
      ctx.fillStyle = skyLow;
      ctx.fillRect(wx, wy + 68, ww, 32);

      // 3. Sky details
      if (phase === 'night') {
        if (stargaze) {
          // Soft lunar halo & subtle horizon glow when the room lamp is off
          ctx.fillStyle = 'rgba(245, 236, 220, 0.14)';
          ctx.fillRect(138, 19, 20, 22);
          ctx.fillStyle = 'rgba(130, 165, 230, 0.12)';
          ctx.fillRect(wx, wy + 76, ww, 18);
        }
        ctx.fillStyle = stargaze ? '#FFFDF5' : '#F5ECDC';
        ctx.fillRect(142, 24, 12, 12);
        ctx.fillRect(144, 22, 8, 16);
        ctx.fillStyle = skyTop;
        ctx.fillRect(147, 23, 9, 11);

        STARS.forEach(([sx, sy], idx) => {
          const twinkle = reduceMotion ? true : Math.floor(now / 900 + idx) % 3 !== 0;
          ctx.fillStyle = twinkle ? (stargaze ? '#FFFFFF' : '#FAF5E8') : '#8D99AE';
          ctx.fillRect(sx, sy, 2, 2);
          if (stargaze && twinkle && idx % 3 === 0) {
            ctx.fillStyle = 'rgba(255, 253, 245, 0.72)';
            ctx.fillRect(sx - 1, sy, 4, 1);
            ctx.fillRect(sx, sy - 1, 1, 4);
          }
        });

        if (stargaze) {
          EXTRA_STARS.forEach(([sx, sy], idx) => {
            const bright = reduceMotion ? true : Math.floor(now / 1100 + idx) % 2 === 0;
            ctx.fillStyle = bright ? '#DCE8FF' : '#7B93C4';
            ctx.fillRect(sx, sy, 1, 1);
          });
        }
      } else {
        const drift = reduceMotion ? 0 : Math.floor((now / 1600) % (ww + 40));
        const c1x = wx + ((24 + drift) % (ww - 26));
        const c2x = wx + ((96 + Math.floor(drift * 0.7)) % (ww - 24));
        ctx.fillStyle = pal.cloud;
        ctx.fillRect(c1x, wy + 18, 24, 6);
        ctx.fillRect(c1x + 4, wy + 14, 14, 4);
        ctx.fillRect(c2x, wy + 32, 20, 5);
        ctx.fillRect(c2x + 5, wy + 29, 10, 3);
      }

      // 3b. Layered pine forest outside the window
      drawForestLandscape(ctx, wx, wy, ww, wh, pal);

      // 4. Rain streaks on window glass
      if (ambient === 'rain' || ambient === 'rain_closed') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(wx, wy, ww, wh);
        ctx.clip();
        ctx.fillStyle =
          phase === 'night'
            ? 'rgba(190, 215, 235, 0.42)'
            : 'rgba(255, 253, 247, 0.52)';
        const step = reduceMotion ? 0 : Math.floor(now / 180);
        RAIN_DROPS.forEach(([rx, ry, len], idx) => {
          const travel = (step * (3 + (idx % 2))) % Math.max(1, wh - len);
          const yPos = wy + ((ry - wy + travel) % Math.max(1, wh - len));
          const xPos = rx;
          ctx.fillRect(xPos, yPos, 1, len);
        });
        ctx.restore();
      }

      // 5. 2x2 Wooden window mullions (cracked open slightly for 'rain', shut for 'rain_closed')
      const sashGap = ambient === 'rain' ? 6 : 0;
      const midX = wx + Math.floor(ww / 2) - 2;
      const midY = wy + Math.floor(wh / 2) - 2;
      if (sashGap > 0) {
        ctx.fillStyle = 'rgba(20, 14, 11, 0.55)';
        ctx.fillRect(wx, midY + 5, ww, sashGap);
      }
      ctx.fillStyle = pal.frame;
      ctx.fillRect(midX, wy, 5, wh);
      ctx.fillRect(wx, midY, ww, 5);
      ctx.fillStyle = pal.frameLight;
      ctx.fillRect(midX + 1, wy, 1, wh);
      ctx.fillRect(wx, midY + 1, ww, 1);
      if (sashGap > 0) {
        ctx.fillStyle = pal.frameLight;
        ctx.fillRect(wx, midY + 5 + sashGap, ww, 2);
      }

      // 6. Soft amber lamp glow cone
      if (lampLit) {
        ctx.fillStyle = 'rgba(233, 185, 110, 0.14)';
        ctx.fillRect(216, 62, 74, 56);
        ctx.fillStyle = 'rgba(233, 185, 110, 0.10)';
        ctx.fillRect(194, 80, 112, 38);
      }

      // 7. Cozy wooden bookshelf on the far right wall
      const bx = 284;
      ctx.fillStyle = pal.frame;
      ctx.fillRect(bx, 18, 32, 98);
      ctx.fillStyle = pal.frameLight;
      ctx.fillRect(bx + 1, 18, 2, 98);
      ctx.fillStyle = pal.sillTop;
      ctx.fillRect(bx, 48, 32, 3);
      ctx.fillRect(bx, 78, 32, 3);
      ctx.fillRect(bx, 108, 32, 3);
      ctx.fillStyle = '#2F6E49';
      ctx.fillRect(bx + 4, 32, 6, 16);
      ctx.fillStyle = '#E9B96E';
      ctx.fillRect(bx + 11, 35, 5, 13);
      ctx.fillStyle = '#9F4629';
      ctx.fillRect(bx + 17, 30, 7, 18);
      ctx.fillStyle = '#FAF5E8';
      ctx.fillRect(bx + 25, 34, 4, 14);
      ctx.fillStyle = '#4E7A56';
      ctx.fillRect(bx + 4, 61, 7, 17);
      const readingBook = now < bookUntilRef.current;
      ctx.fillStyle = '#B86B4B';
      ctx.fillRect(bx + (readingBook ? 10 : 12), 65, 6, 13);
      if (readingBook) {
        ctx.fillStyle = '#FAF5E8';
        ctx.fillRect(bx + 16, 66, 2, 11);
      }
      ctx.fillStyle = '#7EA368';
      ctx.fillRect(bx + 21, 68, 7, 10);
      ctx.fillStyle = '#232133';
      ctx.fillRect(bx + 4, 92, 6, 16);
      ctx.fillStyle = '#E9B96E';
      ctx.fillRect(bx + 11, 90, 7, 18);
      ctx.fillStyle = '#2F6E49';
      ctx.fillRect(bx + 19, 95, 9, 13);

      // 8. Wooden windowsill & desk planks
      ctx.fillStyle = pal.sillTop;
      ctx.fillRect(0, 116, WIDTH, 6);
      ctx.fillStyle = pal.sillFront;
      ctx.fillRect(0, 122, WIDTH, 4);
      ctx.fillStyle = pal.desk;
      ctx.fillRect(0, 126, WIDTH, HEIGHT - 126);
      ctx.fillStyle = pal.deskGrain;
      ctx.fillRect(18, 138, 64, 2);
      ctx.fillRect(130, 150, 88, 2);
      ctx.fillRect(242, 136, 52, 2);
      ctx.fillRect(46, 164, 72, 2);

      // 8b. Cozy wooden desk chair
      drawChair(ctx, pal, hoodieWornRef.current);

      // 9. Vintage curved desk lamp
      ctx.fillStyle = '#5C3A2C';
      ctx.fillRect(248, 112, 28, 6);
      ctx.fillStyle = '#8F5036';
      ctx.fillRect(252, 110, 20, 3);
      ctx.fillStyle = '#6E4732';
      ctx.fillRect(260, 66, 5, 45);
      ctx.fillStyle = '#C97B59';
      ctx.fillRect(246, 46, 32, 6);
      ctx.fillStyle = '#E9B96E';
      ctx.fillRect(240, 52, 44, 12);
      ctx.fillStyle = '#F5D89A';
      ctx.fillRect(244, 54, 12, 8);
      ctx.fillStyle = lampLit ? '#FFF8D6' : '#7D6A54';
      ctx.fillRect(256, 64, 12, 4);

      // 10. Cozy hot chocolate mug + rising steam (lifts slightly on sip)
      const sipping = now < sipUntilRef.current && !reduceMotion;
      const mugY = sipping ? 99 : 102;
      ctx.fillStyle = '#EFE6D4';
      ctx.fillRect(202, mugY, 14, 14);
      ctx.fillStyle = '#D7C4A3';
      ctx.fillRect(212, mugY, 4, 14);
      ctx.fillStyle = '#EFE6D4';
      ctx.fillRect(216, mugY + 3, 4, 2);
      ctx.fillRect(218, mugY + 5, 2, 4);
      ctx.fillRect(216, mugY + 9, 4, 2);
      ctx.fillStyle = '#6B3A26';
      ctx.fillRect(204, mugY + 1, 10, 2);

      if (!paused || sipping) {
        const steamTick = reduceMotion ? 0 : Math.floor(now / (sipping ? 260 : 650)) % 2;
        ctx.fillStyle = sipping ? 'rgba(250, 245, 232, 0.8)' : 'rgba(250, 245, 232, 0.55)';
        ctx.fillRect(206 + steamTick, mugY - 6, 2, 4);
        ctx.fillRect(211 - steamTick, mugY - 9, 2, 4);
        if (sipping) {
          ctx.fillRect(208 - steamTick, mugY - 13, 2, 3);
        }
      }

      // 11. Warm dust motes when Warm hum is active
      if (ambient === 'brown') {
        const drift = reduceMotion ? 0 : Math.round(Math.sin(now / 1400) * 3);
        ctx.fillStyle = 'rgba(233, 185, 110, 0.65)';
        ctx.fillRect(228 + drift, 78, 2, 2);
        ctx.fillRect(246 - drift, 90, 2, 2);
        ctx.fillRect(274 + drift, 84, 2, 2);
      }

      // 12. Extra-fluffy cloud-white cat curled by the sill + rare Zelda-style meow bubble
      const catX = 142;
      const catY = 96;
      const tailWag = paused || reduceMotion ? 0 : Math.round(Math.sin(now / 700) * 2.2);
      // Soft contact shadow on windowsill
      ctx.fillStyle = 'rgba(20, 14, 12, 0.24)';
      ctx.fillRect(catX + 1, catY + 21, 34, 3);
      // Plume tail (thick fluffy white brush)
      ctx.fillStyle = '#C9C0B4';
      ctx.fillRect(catX + 24, catY + 12, 11, 9);
      ctx.fillRect(catX + 29, catY + 4 + tailWag, 7, 12);
      ctx.fillStyle = '#F7F3EB';
      ctx.fillRect(catX + 25, catY + 13, 9, 7);
      ctx.fillRect(catX + 30, catY + 5 + tailWag, 5, 9);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(catX + 31, catY + 6 + tailWag, 3, 6);
      // Extra-fluffy loaf body + scalloped fur edges
      ctx.fillStyle = '#C9C0B4';
      ctx.fillRect(catX + 2, catY + 9, 27, 13);
      ctx.fillRect(catX + 1, catY + 11, 30, 10);
      ctx.fillStyle = '#F5F0E6';
      ctx.fillRect(catX + 3, catY + 9, 25, 11);
      ctx.fillRect(catX + 2, catY + 12, 27, 7);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(catX + 6, catY + 10, 16, 8);
      // Fluffy cheek ruff & mane around neck
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(catX + 1, catY + 8, 6, 8);
      ctx.fillRect(catX + 16, catY + 8, 7, 8);
      // Big rounded fluffy white head
      ctx.fillStyle = '#C9C0B4';
      ctx.fillRect(catX + 1, catY + 1, 21, 15);
      ctx.fillRect(catX + 3, catY - 1, 17, 18);
      ctx.fillStyle = '#F7F3EB';
      ctx.fillRect(catX + 2, catY + 1, 19, 13);
      ctx.fillRect(catX + 4, catY, 15, 15);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(catX + 5, catY + 1, 13, 12);
      // Tall fluffy triangular ears with ear-tufts
      ctx.fillStyle = '#C9C0B4';
      ctx.fillRect(catX + 1, catY - 5, 6, 6);
      ctx.fillRect(catX + 2, catY - 8, 4, 3);
      ctx.fillRect(catX + 15, catY - 5, 6, 6);
      ctx.fillRect(catX + 16, catY - 8, 4, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(catX + 2, catY - 5, 4, 5);
      ctx.fillRect(catX + 16, catY - 5, 4, 5);
      ctx.fillStyle = '#F3B6C6';
      ctx.fillRect(catX + 3, catY - 4, 2, 3);
      ctx.fillRect(catX + 17, catY - 4, 2, 3);
      // Whisker puffs, sweet dark eyes, pink nose & whiskers
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(catX + 5, catY + 9, 5, 3);
      ctx.fillRect(catX + 12, catY + 9, 5, 3);
      const petting = now < petUntilRef.current;
      if (petting) {
        // Happy closed squint eyes + warm cheek blush + tiny floating pixel hearts
        ctx.fillStyle = '#262126';
        ctx.fillRect(catX + 6, catY + 8, 3, 1);
        ctx.fillRect(catX + 14, catY + 8, 3, 1);
        ctx.fillStyle = '#F29CB0';
        ctx.fillRect(catX + 4, catY + 10, 2, 1);
        ctx.fillRect(catX + 17, catY + 10, 2, 1);
        const heartBob = reduceMotion ? 0 : Math.floor(now / 220) % 2;
        ctx.fillRect(catX + 8, catY - 12 - heartBob, 2, 2);
        ctx.fillRect(catX + 11, catY - 12 - heartBob, 2, 2);
        ctx.fillRect(catX + 9, catY - 10 - heartBob, 3, 2);
        ctx.fillRect(catX + 10, catY - 8 - heartBob, 1, 1);
      } else {
        ctx.fillStyle = '#262126';
        ctx.fillRect(catX + 6, catY + 7, 3, 2);
        ctx.fillRect(catX + 14, catY + 7, 3, 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(catX + 6, catY + 7, 1, 1);
        ctx.fillRect(catX + 14, catY + 7, 1, 1);
      }
      ctx.fillStyle = '#F29CB0';
      ctx.fillRect(catX + 10, catY + 9, 3, 2);
      ctx.fillStyle = '#8C8076';
      ctx.fillRect(catX - 3, catY + 8, 3, 1);
      ctx.fillRect(catX - 2, catY + 11, 2, 1);
      ctx.fillRect(catX + 22, catY + 8, 3, 1);
      ctx.fillRect(catX + 22, catY + 11, 2, 1);

      // Less frequent Zelda-style pixel dialogue bubble: "MEOW" (~every 32s)
      const meowCycleMs = 32000;
      const meowCycleIndex = Math.floor(now / meowCycleMs);
      const meowPhase = now % meowCycleMs;
      const showMeow = !reduceMotion && meowPhase < 2100;
      if (showMeow) {
        if (lastMeowCycleRef.current !== meowCycleIndex) {
          lastMeowCycleRef.current = meowCycleIndex;
          onMeowRef.current?.();
        }
        const bob = meowPhase < 350 ? -1 : 0;
        const bx = catX - 8;
        const by = catY - 29 + bob;
        const bw = 39;
        const bh = 14;
        ctx.fillStyle = '#1B1612';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = '#F6E7C1';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#C99B49';
        ctx.fillRect(bx + 1, by + 1, bw - 2, 1);
        ctx.fillRect(bx + 1, by + bh - 2, bw - 2, 1);
        ctx.fillRect(bx + 1, by + 1, 1, bh - 2);
        ctx.fillRect(bx + bw - 2, by + 1, 1, bh - 2);
        ctx.fillStyle = '#1B1612';
        ctx.fillRect(bx + 15, by + bh, 5, 2);
        ctx.fillRect(bx + 16, by + bh + 2, 3, 2);
        ctx.fillStyle = '#F6E7C1';
        ctx.fillRect(bx + 16, by + bh - 1, 3, 3);

        ctx.fillStyle = '#241B14';
        const drawGlyph = (glyph: string[], gx: number, gy: number) => {
          glyph.forEach((row, r) => {
            for (let c = 0; c < row.length; c += 1) {
              if (row[c] === '#') ctx.fillRect(gx + c, gy + r, 1, 1);
            }
          });
        };
        const M = ['#   #', '## ##', '# # #', '#   #', '#   #'];
        const E = ['###', '#  ', '## ', '#  ', '###'];
        const O = ['###', '# #', '# #', '# #', '###'];
        const W = ['#   #', '#   #', '# # #', '## ##', '#   #'];
        drawGlyph(M, bx + 4, by + 4);
        drawGlyph(E, bx + 11, by + 4);
        drawGlyph(O, bx + 17, by + 4);
        drawGlyph(W, bx + 23, by + 4);
      }

      // 13. Single potted centerpiece: Water Lily in Gentle Flow, Sweet Basil in Focus/Break
      const rustling = now < rustleUntilRef.current;
      const rustlePhase = rustling ? Math.floor(now / 95) % 4 : 0;
      const rustleOffset = [0, 2, -2, 1][rustlePhase] ?? 0;
      const sway = reduceMotion ? 0 : rustling ? rustleOffset : 0;
      const plantSway = paused ? 0 : sway;
      if (mode === 'gentle_flow') {
        drawPottedWaterLily(ctx, progress, paused, reduceMotion, now, plantSway);
      } else {
        drawBasilPlant(ctx, stageRef.current, plantSway);
      }
      if (rustling && !paused && !reduceMotion) {
        const sparkX = 50 + rustleOffset;
        ctx.fillStyle = 'rgba(250, 245, 232, 0.85)';
        ctx.fillRect(sparkX - 10, 74, 2, 2);
        ctx.fillRect(sparkX + 10, 72, 2, 2);
        ctx.fillRect(sparkX, 68, 2, 2);
      }

      // 14. Curved glass cloche overlay when paused
      if (paused) {
        drawCurvedCloche(ctx);
      }

      if (shouldAnimate(now)) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const scheduleRedraw = () => {
      cancelAnimationFrame(rafId);
      lastDraw = 0;
      rafId = requestAnimationFrame(renderFrame);
    };
    wakeRef.current = scheduleRedraw;

    rafId = requestAnimationFrame(renderFrame);

    const onVisibility = () => {
      if (!document.hidden && shouldAnimate(performance.now())) {
        scheduleRedraw();
      }
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      reduceMotion = event.matches;
      scheduleRedraw();
    };

    const onCanvasClick = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const lx = ((event.clientX - rect.left) / rect.width) * WIDTH;
      const ly = ((event.clientY - rect.top) / rect.height) * HEIGHT;
      const now = performance.now();

      if (lx >= 284 && ly >= 16 && ly <= 122) {
        bookUntilRef.current = now + 1600;
        onInteractRef.current?.({ kind: 'bookshelf' });
        scheduleRedraw();
        return;
      }

      if (lx >= 236 && lx < 284 && ly >= 42 && ly <= 122) {
        lampOffRef.current = !lampOffRef.current;
        const isNight = getDayPhase(stateRef.current.darkMode) === 'night';
        onInteractRef.current?.({ kind: 'lamp', lampOn: !lampOffRef.current, isNight });
        scheduleRedraw();
        return;
      }

      if (lx >= 196 && lx <= 226 && ly >= 88 && ly <= 122) {
        sipUntilRef.current = now + 1200;
        onInteractRef.current?.({ kind: 'mug' });
        scheduleRedraw();
        return;
      }

      if (lx >= 136 && lx <= 184 && ly >= 82 && ly <= 124) {
        petUntilRef.current = now + 1500;
        onInteractRef.current?.({ kind: 'cat' });
        scheduleRedraw();
        return;
      }

      if (lx >= 82 && lx <= 130 && ly >= 86 && ly <= 132) {
        hoodieWornRef.current = !hoodieWornRef.current;
        onInteractRef.current?.({ kind: 'hoodie', worn: hoodieWornRef.current });
        scheduleRedraw();
        return;
      }

      if (lx >= 24 && lx <= 78 && ly >= 62 && ly <= 124) {
        if (!reduceMotion) {
          rustleUntilRef.current = now + 950;
          scheduleRedraw();
        }
        onInteractRef.current?.({ kind: 'plant' });
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    motionQuery?.addEventListener?.('change', onMotionChange);
    canvas.addEventListener('click', onCanvasClick);
    return () => {
      wakeRef.current = null;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery?.removeEventListener?.('change', onMotionChange);
      canvas.removeEventListener('click', onCanvasClick);
    };
  }, []);

  useEffect(() => {
    wakeRef.current?.();
  }, [mode, status, paused, ambient, darkMode]);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      title="Tap the plant, hoodie, cat, hot chocolate, lamp, or bookshelf"
      className="sprout-pixel-canvas w-full aspect-[16/9] border-2 border-[var(--color-sprout-border)] cursor-pointer"
      aria-label="SproutDesk 16-bit sweet basil windowsill"
    />
  );
}
