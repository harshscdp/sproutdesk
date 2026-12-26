import { describe, expect, it } from 'vitest';
import {
  createInitialTimerState,
  recommendRestMinutes,
  stepTimerState
} from '../workers/timer.worker.ts';

describe('SproutDesk timer engine', () => {
  it('stays drift-safe across wall-clock jumps in Focus Sprint', () => {
    const startMs = 1_700_000_000_000;
    const initial = createInitialTimerState('focus_sprint');
    const started = stepTimerState(initial, {
      type: 'start',
      mode: 'focus_sprint',
      durationMs: 25 * 60 * 1000,
      nowMs: startMs
    });

    const mid = stepTimerState(started, {
      type: 'tick',
      nowMs: startMs + 10 * 60 * 1000
    });
    expect(mid.remainingMs).toBe(15 * 60 * 1000);
    expect(mid.status).toBe('running');

    const finished = stepTimerState(mid, {
      type: 'tick',
      nowMs: startMs + 26 * 60 * 1000
    });
    expect(finished.status).toBe('completed');
    expect(finished.remainingMs).toBe(0);
  });

  it('supports glass-cloche pause with a one-line note and resume', () => {
    const startMs = 1_700_000_000_000;
    const started = stepTimerState(createInitialTimerState('focus_sprint'), {
      type: 'start',
      mode: 'focus_sprint',
      durationMs: 15 * 60 * 1000,
      nowMs: startMs
    });

    const paused = stepTimerState(started, {
      type: 'pause',
      nowMs: startMs + 5 * 60 * 1000,
      pauseNote: 'refilling chai'
    });
    expect(paused.status).toBe('paused');
    expect(paused.remainingMs).toBe(10 * 60 * 1000);
    expect(paused.pauseNote).toBe('refilling chai');

    const resumed = stepTimerState(paused, {
      type: 'resume',
      nowMs: startMs + 30 * 60 * 1000
    });
    expect(resumed.status).toBe('running');
    expect(resumed.targetEndTimestamp).toBe(startMs + 40 * 60 * 1000);
  });

  it('adds one-tap grace minutes without guilt', () => {
    const startMs = 1_700_000_000_000;
    const started = stepTimerState(createInitialTimerState('focus_sprint'), {
      type: 'start',
      mode: 'focus_sprint',
      durationMs: 25 * 60 * 1000,
      nowMs: startMs
    });

    const graced = stepTimerState(started, {
      type: 'add_grace',
      minutes: 5,
      nowMs: startMs + 20 * 60 * 1000
    });
    expect(graced.graceUsedCount).toBe(1);
    expect(graced.remainingMs).toBe(10 * 60 * 1000);
  });

  it('tracks Gentle Flow elapsed time and proportional rest ladder', () => {
    const startMs = 1_700_000_000_000;
    const started = stepTimerState(createInitialTimerState('gentle_flow'), {
      type: 'start',
      mode: 'gentle_flow',
      nowMs: startMs
    });
    const paused = stepTimerState(started, {
      type: 'pause',
      nowMs: startMs + 50 * 60 * 1000
    });
    expect(paused.elapsedFlowMs).toBe(50 * 60 * 1000);
    expect(recommendRestMinutes(paused.elapsedFlowMs)).toBe(10);
  });
});
