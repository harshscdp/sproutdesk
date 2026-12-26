export type TimerMode = 'focus_sprint' | 'break' | 'gentle_flow';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  remainingMs: number;
  elapsedFlowMs: number;
  targetEndTimestamp: number | null;
  graceUsedCount: number;
  pauseNote: string;
}

export type WorkerCommand =
  | { type: 'start'; mode: TimerMode; durationMs?: number; nowMs?: number }
  | { type: 'pause'; nowMs?: number; pauseNote?: string }
  | { type: 'resume'; nowMs?: number }
  | { type: 'add_grace'; minutes?: number; nowMs?: number }
  | { type: 'reset'; mode?: TimerMode; nowMs?: number }
  | { type: 'restore'; state: TimerState; nowMs?: number }
  | { type: 'tick'; nowMs?: number };

export const GRACE_STEP_MS = 5 * 60 * 1000;
export const GENTLE_FLOW_NUDGE_MS = 90 * 60 * 1000;

export function createInitialTimerState(mode: TimerMode = 'focus_sprint'): TimerState {
  return {
    mode,
    status: 'idle',
    remainingMs: mode === 'focus_sprint' ? 25 * 60 * 1000 : mode === 'break' ? 5 * 60 * 1000 : 0,
    elapsedFlowMs: 0,
    targetEndTimestamp: null,
    graceUsedCount: 0,
    pauseNote: ''
  };
}

export function stepTimerState(state: TimerState, cmd: WorkerCommand): TimerState {
  const now = cmd.nowMs ?? Date.now();

  switch (cmd.type) {
    case 'start': {
      const mode = cmd.mode;
      if (mode === 'gentle_flow') {
        return {
          mode: 'gentle_flow',
          status: 'running',
          remainingMs: 0,
          elapsedFlowMs: 0,
          targetEndTimestamp: now,
          graceUsedCount: 0,
          pauseNote: ''
        };
      }
      const durationMs = Math.max(1000, cmd.durationMs ?? (mode === 'break' ? 5 * 60 * 1000 : 25 * 60 * 1000));
      return {
        mode: mode === 'break' ? 'break' : 'focus_sprint',
        status: 'running',
        remainingMs: durationMs,
        elapsedFlowMs: 0,
        targetEndTimestamp: now + durationMs,
        graceUsedCount: 0,
        pauseNote: ''
      };
    }

    case 'pause': {
      if (state.status !== 'running') return state;
      const pauseNote = cmd.pauseNote ?? state.pauseNote;
      if (state.mode === 'gentle_flow') {
        const anchor = state.targetEndTimestamp ?? now;
        const elapsedFlowMs = state.elapsedFlowMs + Math.max(0, now - anchor);
        return {
          ...state,
          status: 'paused',
          elapsedFlowMs,
          targetEndTimestamp: null,
          pauseNote
        };
      }
      const remainingMs =
        state.targetEndTimestamp !== null
          ? Math.max(0, state.targetEndTimestamp - now)
          : state.remainingMs;
      return {
        ...state,
        status: 'paused',
        remainingMs,
        targetEndTimestamp: null,
        pauseNote
      };
    }

    case 'resume': {
      if (state.status !== 'paused') return state;
      if (state.mode === 'gentle_flow') {
        return {
          ...state,
          status: 'running',
          targetEndTimestamp: now
        };
      }
      const remainingMs = Math.max(1000, state.remainingMs);
      return {
        ...state,
        status: 'running',
        remainingMs,
        targetEndTimestamp: now + remainingMs
      };
    }

    case 'add_grace': {
      const stepMs = (cmd.minutes ?? 5) * 60 * 1000;
      const baseRemaining =
        state.status === 'running' && state.targetEndTimestamp !== null
          ? Math.max(0, state.targetEndTimestamp - now)
          : state.remainingMs;
      const nextRemaining = baseRemaining + stepMs;
      return {
        ...state,
        mode: 'focus_sprint',
        status: 'running',
        remainingMs: nextRemaining,
        targetEndTimestamp: now + nextRemaining,
        graceUsedCount: state.graceUsedCount + 1
      };
    }

    case 'tick': {
      if (state.status !== 'running') return state;
      if (state.mode === 'gentle_flow') {
        const anchor = state.targetEndTimestamp ?? now;
        const delta = Math.max(0, now - anchor);
        return {
          ...state,
          elapsedFlowMs: state.elapsedFlowMs + delta,
          targetEndTimestamp: now
        };
      }
      if (state.targetEndTimestamp === null) return state;
      const remainingMs = Math.max(0, state.targetEndTimestamp - now);
      if (remainingMs <= 0) {
        return {
          ...state,
          status: 'completed',
          remainingMs: 0,
          targetEndTimestamp: null
        };
      }
      return {
        ...state,
        remainingMs
      };
    }

    case 'restore': {
      const saved = cmd.state;
      if (saved.status === 'running') {
        if (saved.mode === 'gentle_flow') {
          return {
            ...saved,
            targetEndTimestamp: now
          };
        }
        const remainingMs = Math.max(1000, saved.remainingMs);
        return {
          ...saved,
          remainingMs,
          targetEndTimestamp: now + remainingMs
        };
      }
      return { ...saved };
    }

    case 'reset':
      return createInitialTimerState(cmd.mode ?? state.mode);
  }
}

export function recommendRestMinutes(elapsedFlowMs: number): number {
  const minutes = elapsedFlowMs / 60000;
  if (minutes < 15) return 3;
  return Math.min(25, Math.max(5, Math.round(minutes / 5)));
}

let timerState = createInitialTimerState('focus_sprint');
let intervalId: ReturnType<typeof setInterval> | null = null;

function broadcast(): void {
  postMessage({ type: 'state', state: timerState });
}

function ensureLoop(): void {
  if (intervalId !== null) return;
  intervalId = setInterval(() => {
    timerState = stepTimerState(timerState, { type: 'tick', nowMs: Date.now() });
    broadcast();
    if (timerState.status !== 'running' && intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }, 500);
}

if (typeof window === 'undefined' && typeof self !== 'undefined') {
  self.addEventListener('message', (event: MessageEvent<WorkerCommand>) => {
    timerState = stepTimerState(timerState, event.data);
    broadcast();
    if (timerState.status === 'running') {
      ensureLoop();
    }
  });
}
