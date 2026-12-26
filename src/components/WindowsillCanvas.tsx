import { useEffect, useRef } from 'react';
import type { TimerStatus } from '../workers/timer.worker.ts';

interface WindowsillCanvasProps {
  status: TimerStatus;
  progress: number;
  paused: boolean;
}

const WIDTH = 320;
const HEIGHT = 180;

export function WindowsillCanvas({ status, progress, paused }: WindowsillCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reduceMotion = motionQuery?.matches ?? false;

    let rafId = 0;
    let lastDraw = 0;
    const intervalMs = 1000 / 8;

    const renderFrame = (now: number) => {
      if (document.hidden) return;
      if (!reduceMotion && now - lastDraw < intervalMs) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDraw = now;

      ctx.imageSmoothingEnabled = false;

      const isDusk = progress > 0.65 || status === 'completed';
      ctx.fillStyle = isDusk ? '#3B2D2F' : '#E6D7BC';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Window sky & warm sill
      ctx.fillStyle = isDusk ? '#5E4B56' : '#F3EAD8';
      ctx.fillRect(28, 18, 150, 96);

      // Desk lamp glow
      ctx.fillStyle = '#E9B96E';
      ctx.fillRect(236, 42, 42, 16);
      ctx.fillStyle = '#9F4629';
      ctx.fillRect(248, 58, 18, 58);

      // Wooden windowsill / desk
      ctx.fillStyle = '#2A1D17';
      ctx.fillRect(0, 118, WIDTH, 62);
      ctx.fillStyle = '#B86B4B';
      ctx.fillRect(0, 116, WIDTH, 6);

      // Terracotta pot
      ctx.fillStyle = '#9F4629';
      ctx.fillRect(92, 86, 44, 30);
      ctx.fillStyle = '#B86B4B';
      ctx.fillRect(88, 82, 52, 6);

      // Sweet basil foliage (grows subtly with progress)
      const sway = paused || reduceMotion ? 0 : Math.round(Math.sin(now / 1200) * 1);
      const leafHeight = 14 + Math.round(progress * 18);
      ctx.fillStyle = '#2F6E49';
      ctx.fillRect(102 + sway, 82 - leafHeight, 24, leafHeight);
      ctx.fillStyle = '#4E7A56';
      ctx.fillRect(92 + sway, 72 - Math.round(leafHeight * 0.6), 14, 14);
      ctx.fillRect(122 + sway, 70 - Math.round(leafHeight * 0.6), 14, 14);
      ctx.fillStyle = '#7EA368';
      ctx.fillRect(108 + sway, 74 - leafHeight, 12, 8);

      // Glass cloche pause overlay
      if (paused) {
        ctx.fillStyle = 'rgba(243, 234, 216, 0.36)';
        ctx.fillRect(84, 44, 60, 72);
        ctx.fillStyle = '#F3EAD8';
        ctx.fillRect(90, 50, 4, 58);
      }

      if (status === 'running' && !reduceMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    const onVisibility = () => {
      if (!document.hidden && status === 'running' && !reduceMotion) {
        lastDraw = 0;
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      reduceMotion = event.matches;
      cancelAnimationFrame(rafId);
      lastDraw = 0;
      rafId = requestAnimationFrame(renderFrame);
    };

    document.addEventListener('visibilitychange', onVisibility);
    motionQuery?.addEventListener?.('change', onMotionChange);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery?.removeEventListener?.('change', onMotionChange);
    };
  }, [status, progress, paused]);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      className="sprout-pixel-canvas w-full aspect-[16/9] border border-[var(--color-sprout-soil)]"
      aria-label="SproutDesk sweet basil windowsill"
    />
  );
}
