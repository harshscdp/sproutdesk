import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { SproutAudioEngine, type AmbientSoundKind } from './audio/sproutAudio.ts';
import { WindowsillCanvas } from './components/WindowsillCanvas.tsx';
import { useFloatingPip } from './hooks/useFloatingPip.ts';
import {
  buildSnapshot,
  importSnapshot,
  listSessions,
  loadPreferences,
  parseSnapshot,
  recordSession,
  savePreferences,
  type SessionRecord
} from './storage/sproutDb.ts';
import {
  createInitialTimerState,
  GENTLE_FLOW_NUDGE_MS,
  recommendRestMinutes,
  stepTimerState,
  type TimerMode,
  type TimerState,
  type WorkerCommand
} from './workers/timer.worker.ts';

const SPRINT_PRESETS = [
  { label: '15/5', minutes: 15 },
  { label: '25/5', minutes: 25 },
  { label: '45/10', minutes: 45 },
  { label: '50/10', minutes: 50 },
  { label: '52/17', minutes: 52 }
] as const;

const STARTER_INTENTIONS = [
  'finish one problem set',
  'read & annotate 10 pages',
  'tidy notes, no over-planning'
];

const MAX_IMPORT_BYTES = 1024 * 1024;
const TOAST_DURATION_MS = 5000;

interface ToastState {
  message: string;
  undoState?: TimerState;
}

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatNowLabel(use24Hour: boolean): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour
  });
}

export function App() {
  const initialPrefs = useMemo(() => loadPreferences(), []);
  const workerRef = useRef<Worker | null>(null);
  const audioRef = useRef<SproutAudioEngine | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recordedCompletionRef = useRef<boolean>(false);
  const toastTimeoutRef = useRef<number | null>(null);

  const [timer, setTimer] = useState<TimerState>(() => createInitialTimerState('focus_sprint'));
  const [selectedMinutes, setSelectedMinutes] = useState<number>(initialPrefs.selectedMinutes);
  const [customMinutes, setCustomMinutes] = useState<string>(initialPrefs.customMinutes);
  const [useCustom, setUseCustom] = useState<boolean>(initialPrefs.useCustom);
  const [intention, setIntention] = useState<string>(initialPrefs.intention);
  const [pauseNoteInput, setPauseNoteInput] = useState<string>('');
  const [use24Hour, setUse24Hour] = useState<boolean>(initialPrefs.use24Hour);
  const [darkMode, setDarkMode] = useState<boolean>(() => Boolean(initialPrefs.darkMode));
  const [nowLabel, setNowLabel] = useState<string>(() => formatNowLabel(initialPrefs.use24Hour));
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [snapshotStatus, setSnapshotStatus] = useState<string>('');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [ambient, setAmbient] = useState<AmbientSoundKind>('off');
  const [volume, setVolume] = useState<number>(0.35);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);

  const customValidationError = useMemo(() => {
    if (!useCustom) return '';
    const trimmed = customMinutes.trim();
    if (!trimmed) return 'Enter 1–240 min (using 25m fallback)';
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 240) {
      return 'Use a whole number from 1 to 240 min (using 25m fallback)';
    }
    return '';
  }, [useCustom, customMinutes]);

  const durationMs = useMemo(() => {
    if (!useCustom) return selectedMinutes * 60 * 1000;
    const parsed = Number.parseInt(customMinutes, 10);
    return Number.isInteger(parsed) && parsed >= 1 && parsed <= 240
      ? parsed * 60 * 1000
      : 25 * 60 * 1000;
  }, [useCustom, selectedMinutes, customMinutes]);

  const showToast = useCallback((message: string, undoState?: TimerState) => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    setToast({ message, undoState });
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimeoutRef.current = null;
    }, TOAST_DURATION_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
  }, [darkMode]);

  useEffect(() => {
    const engine = new SproutAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = stageRef.current?.querySelector('canvas') ?? null;
    setCanvasEl(canvas);
  }, []);

  useEffect(() => {
    savePreferences({
      use24Hour,
      selectedMinutes,
      useCustom,
      customMinutes,
      intention,
      darkMode
    });
  }, [use24Hour, selectedMinutes, useCustom, customMinutes, intention, darkMode]);

  useEffect(() => {
    void listSessions(12)
      .then((rows) => setSessions(rows))
      .catch(() => setSnapshotStatus('local storage unavailable in this browser mode'));
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL('./workers/timer.worker.ts', import.meta.url), {
      type: 'module'
    });
    workerRef.current = worker;

    const onMessage = (event: MessageEvent<{ type: string; state?: TimerState }>) => {
      if (event.data?.type === 'state' && event.data.state) {
        setTimer(event.data.state);
      }
    };
    worker.addEventListener('message', onMessage);

    return () => {
      worker.removeEventListener('message', onMessage);
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    setNowLabel(formatNowLabel(use24Hour));
    const id = window.setInterval(() => {
      setNowLabel(formatNowLabel(use24Hour));
    }, 15000);
    return () => window.clearInterval(id);
  }, [use24Hour]);

  useEffect(() => {
    if (timer.status === 'running') {
      recordedCompletionRef.current = false;
      return;
    }
    if (timer.status !== 'completed' || recordedCompletionRef.current) return;
    recordedCompletionRef.current = true;
    audioRef.current?.playBellChime();

    const record: SessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mode: timer.mode,
      intention: intention.trim(),
      pauseNote: timer.pauseNote || pauseNoteInput.trim(),
      durationMs: timer.mode === 'gentle_flow' ? timer.elapsedFlowMs : durationMs,
      graceUsedCount: timer.graceUsedCount,
      completedAt: Date.now()
    };

    void recordSession(record)
      .then(() => listSessions(12).then((rows) => setSessions(rows)))
      .catch(() => setSnapshotStatus('completed (could not write to local storage)'));
  }, [
    timer.status,
    timer.mode,
    timer.pauseNote,
    timer.elapsedFlowMs,
    timer.graceUsedCount,
    intention,
    pauseNoteInput,
    durationMs
  ]);

  const send = useCallback((cmd: WorkerCommand) => {
    if (workerRef.current) {
      workerRef.current.postMessage(cmd);
      return;
    }
    setTimer((prev) => stepTimerState(prev, cmd));
  }, []);

  const handleReset = useCallback(() => {
    if (timer.status === 'running' || timer.status === 'paused') {
      const now = Date.now();
      const snapshotState: TimerState =
        timer.status === 'running'
          ? stepTimerState(timer, { type: 'tick', nowMs: now })
          : { ...timer };
      send({ type: 'reset', mode: timer.mode });
      showToast('timer reset', snapshotState);
      return;
    }
    send({ type: 'reset', mode: timer.mode });
  }, [timer, send, showToast]);

  const handleUndoReset = useCallback(() => {
    if (!toast?.undoState) return;
    send({ type: 'restore', state: toast.undoState });
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }
    setToast(null);
  }, [toast, send]);

  const clockText =
    timer.mode === 'gentle_flow'
      ? formatClock(timer.elapsedFlowMs)
      : timer.status === 'idle'
        ? formatClock(durationMs)
        : formatClock(timer.remainingMs);

  const toggleRun = useCallback(() => {
    if (timer.status === 'running') {
      send({ type: 'pause', pauseNote: pauseNoteInput });
      return;
    }
    if (timer.status === 'paused') {
      send({ type: 'resume' });
      return;
    }
    send({ type: 'start', mode: timer.mode, durationMs });
  }, [timer.status, timer.mode, durationMs, pauseNoteInput, send]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        toggleRun();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleRun, handleReset]);

  const pip = useFloatingPip({
    canvas: canvasEl,
    clockText,
    intention,
    isRunning: timer.status === 'running',
    onToggleRun: toggleRun
  });

  const progress = useMemo(() => {
    if (timer.mode === 'gentle_flow') {
      return Math.min(1, timer.elapsedFlowMs / GENTLE_FLOW_NUDGE_MS);
    }
    if (timer.status === 'idle' || durationMs <= 0) return 0;
    return Math.min(1, Math.max(0, 1 - timer.remainingMs / durationMs));
  }, [timer, durationMs]);

  const switchMode = (mode: TimerMode) => {
    send({ type: 'reset', mode });
  };

  const selectPresetMinutes = (minutes: number) => {
    setUseCustom(false);
    setSelectedMinutes(minutes);
    if (timer.status === 'completed') {
      send({ type: 'reset', mode: 'focus_sprint' });
    }
  };

  const selectAmbient = (next: AmbientSoundKind) => {
    setAmbient(next);
    audioRef.current?.setAmbient(next);
  };

  const updateVolume = (nextVolume: number) => {
    setVolume(nextVolume);
    audioRef.current?.setVolume(nextVolume);
  };

  const handleExportSnapshot = async () => {
    try {
      const allSessions = await listSessions(500);
      const snapshot = buildSnapshot(
        { use24Hour, selectedMinutes, useCustom, customMinutes, intention, darkMode },
        allSessions
      );
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `sproutdesk-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      const msg = `exported ${allSessions.length} sessions`;
      setSnapshotStatus(msg);
      showToast(msg);
    } catch {
      const msg = 'could not export snapshot';
      setSnapshotStatus(msg);
      showToast(msg);
    }
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const isJsonFile =
        file.type === 'application/json' || file.name.toLowerCase().endsWith('.json');
      if (!isJsonFile) {
        const msg = 'please choose a .json snapshot';
        setSnapshotStatus(msg);
        showToast(msg);
        return;
      }
      if (file.size > MAX_IMPORT_BYTES) {
        const msg = 'snapshot too large (max 1 MB)';
        setSnapshotStatus(msg);
        showToast(msg);
        return;
      }
      const text = await file.text();
      const snapshot = parseSnapshot(text);
      const count = await importSnapshot(snapshot);
      setUse24Hour(snapshot.preferences.use24Hour);
      setSelectedMinutes(snapshot.preferences.selectedMinutes);
      setUseCustom(snapshot.preferences.useCustom);
      setCustomMinutes(snapshot.preferences.customMinutes);
      setIntention(snapshot.preferences.intention);
      if (typeof snapshot.preferences.darkMode === 'boolean') {
        setDarkMode(snapshot.preferences.darkMode);
      }
      const rows = await listSessions(12);
      setSessions(rows);
      const msg = `imported ${count} sessions`;
      setSnapshotStatus(msg);
      showToast(msg);
    } catch {
      const msg = 'invalid snapshot file';
      setSnapshotStatus(msg);
      showToast(msg);
    } finally {
      event.target.value = '';
    }
  };

  return (
    <main
      data-theme={darkMode ? 'dark' : 'light'}
      className="min-h-screen bg-[var(--color-sprout-soil)] text-[var(--color-sprout-parchment)] flex items-center justify-center p-4"
    >
      <section className="w-full max-w-2xl bg-[var(--color-sprout-parchment)] text-[var(--color-sprout-ink)] border-2 border-[var(--color-sprout-border)] p-4 space-y-4">
        <header className="flex items-center justify-between gap-2 border-b border-[var(--color-sprout-cream)] pb-2">
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight">SproutDesk</h1>
            <p className="text-xs text-[var(--color-sprout-muted)]">
              quiet windowsill · local-only
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs shrink-0">
            <span className="tabular-nums whitespace-nowrap">{nowLabel}</span>
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="px-2 py-1 border border-[var(--color-sprout-border)] bg-[var(--color-sprout-cream)]"
            >
              {darkMode ? 'light' : 'dark'}
            </button>
            <button
              type="button"
              onClick={() => setUse24Hour((v) => !v)}
              className="px-2 py-1 border border-[var(--color-sprout-border)] bg-[var(--color-sprout-cream)]"
            >
              {use24Hour ? '24h' : '12h'}
            </button>
            <button
              type="button"
              onClick={() => void pip.togglePip()}
              className="px-2 py-1 border border-[var(--color-sprout-border)] bg-[var(--color-sprout-cream)]"
            >
              {pip.activeKind === 'none' ? 'float' : 'dock'}
            </button>
          </div>
        </header>

        <div ref={stageRef}>
          <WindowsillCanvas
            status={timer.status}
            progress={progress}
            paused={timer.status === 'paused'}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => switchMode('focus_sprint')}
              className={`px-3 py-1 text-xs border border-[var(--color-sprout-border)] ${
                timer.mode === 'focus_sprint'
                  ? 'bg-[#2F6E49] text-[#F3EAD8]'
                  : 'bg-[var(--color-sprout-cream)]'
              }`}
            >
              Focus Sprint
            </button>
            <button
              type="button"
              onClick={() => switchMode('gentle_flow')}
              className={`px-3 py-1 text-xs border border-[var(--color-sprout-border)] ${
                timer.mode === 'gentle_flow'
                  ? 'bg-[#2F6E49] text-[#F3EAD8]'
                  : 'bg-[var(--color-sprout-cream)]'
              }`}
            >
              Gentle Flow
            </button>
          </div>

          <div className="text-2xl font-bold tabular-nums" aria-live="off">
            {clockText}
          </div>
        </div>

        {timer.mode === 'focus_sprint' && (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {SPRINT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => selectPresetMinutes(preset.minutes)}
                  className={`px-2 py-1 border border-[var(--color-sprout-border)] ${
                    !useCustom && selectedMinutes === preset.minutes
                      ? 'bg-[var(--color-sprout-sun)] text-[#1F1814]'
                      : 'bg-[var(--color-sprout-cream)]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={useCustom}
                  onChange={(e) => {
                    setUseCustom(e.target.checked);
                    if (timer.status === 'completed') {
                      send({ type: 'reset', mode: 'focus_sprint' });
                    }
                  }}
                  className="accent-[#2F6E49]"
                />
                <span>custom</span>
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={customMinutes}
                  onChange={(e) => {
                    setCustomMinutes(e.target.value);
                    if (timer.status === 'completed') {
                      send({ type: 'reset', mode: 'focus_sprint' });
                    }
                  }}
                  aria-label="Custom focus minutes"
                  aria-invalid={Boolean(customValidationError)}
                  className={`w-14 px-1.5 py-0.5 border bg-[var(--color-sprout-input)] tabular-nums ${
                    customValidationError
                      ? 'border-[#9F4629]'
                      : 'border-[var(--color-sprout-border)]'
                  }`}
                />
              </label>
            </div>
            {customValidationError && (
              <p className="text-[11px] text-[#9F4629]" role="alert">
                {customValidationError}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(['off', 'rain', 'brown'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => selectAmbient(kind)}
              className={`px-2.5 py-1 border border-[var(--color-sprout-border)] ${
                ambient === kind
                  ? 'bg-[var(--color-sprout-sun)] text-[#1F1814]'
                  : 'bg-[var(--color-sprout-cream)]'
              }`}
            >
              {kind}
            </button>
          ))}
          <label className="flex items-center gap-1.5">
            <span>vol</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => updateVolume(Number.parseFloat(e.target.value))}
              aria-label="Ambient volume"
              className="w-20 accent-[#2F6E49]"
            />
          </label>
          <button
            type="button"
            onClick={() => audioRef.current?.playBellChime()}
            className="px-2 py-1 border border-[var(--color-sprout-border)] bg-[var(--color-sprout-cream)]"
          >
            chime
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {STARTER_INTENTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setIntention(item)}
                className="px-2 py-0.5 border border-[var(--color-sprout-cream)] bg-[var(--color-sprout-cream)]"
              >
                {item}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            placeholder="one gentle intention for this block..."
            aria-label="Session intention"
            className="w-full px-2.5 py-1.5 text-xs border border-[var(--color-sprout-border)] bg-[var(--color-sprout-input)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {timer.status !== 'running' ? (
              <button
                type="button"
                onClick={toggleRun}
                aria-keyshortcuts="Space"
                className="px-4 py-1.5 text-xs font-semibold bg-[#2F6E49] text-[#F3EAD8] border border-[var(--color-sprout-border)]"
              >
                {timer.status === 'paused' ? 'Resume' : 'Start'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => send({ type: 'pause', pauseNote: pauseNoteInput })}
                aria-keyshortcuts="Space"
                className="px-4 py-1.5 text-xs font-semibold bg-[#9F4629] text-[#F3EAD8] border border-[var(--color-sprout-border)]"
              >
                Cloche Pause
              </button>
            )}

            {timer.mode === 'focus_sprint' && (
              <button
                type="button"
                onClick={() => {
                  send({ type: 'add_grace', minutes: 5 });
                  showToast('+5 min added');
                }}
                className="px-3 py-1.5 text-xs bg-[var(--color-sprout-sun)] text-[#1F1814] border border-[var(--color-sprout-border)]"
              >
                +5 min
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              aria-keyshortcuts="r"
              className="px-3 py-1.5 text-xs bg-[var(--color-sprout-cream)] border border-[var(--color-sprout-border)]"
            >
              Reset
            </button>
          </div>

          <span className="hidden sm:inline text-[11px] text-[var(--color-sprout-muted)]">
            space: start/pause · r: reset
          </span>
        </div>

        {timer.status === 'paused' && (
          <div className="p-2.5 bg-[var(--color-sprout-cream)] border border-[var(--color-sprout-border)] text-xs space-y-1">
            <p className="font-semibold">under the glass cloche — no penalty</p>
            <input
              type="text"
              value={pauseNoteInput}
              onChange={(e) => setPauseNoteInput(e.target.value)}
              placeholder="optional one-line note (chai, stretch, call)..."
              aria-label="Pause note"
              className="w-full px-2 py-1 border border-[var(--color-sprout-border)] bg-[var(--color-sprout-input)]"
            />
            {timer.mode === 'gentle_flow' && (
              <p className="text-[var(--color-sprout-muted)]">
                suggested rest: ~{recommendRestMinutes(timer.elapsedFlowMs)} min
              </p>
            )}
          </div>
        )}

        {timer.mode === 'gentle_flow' && timer.elapsedFlowMs >= GENTLE_FLOW_NUDGE_MS && (
          <p className="text-xs text-[#9F4629]">
            90m soft nudge: whenever you step away, ~{recommendRestMinutes(timer.elapsedFlowMs)} min
            rest fits this block.
          </p>
        )}

        <footer className="border-t border-[var(--color-sprout-cream)] pt-3 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportSnapshot()}
                className="px-2.5 py-1 border border-[var(--color-sprout-border)] bg-[var(--color-sprout-cream)]"
              >
                export json
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 border border-[var(--color-sprout-border)] bg-[var(--color-sprout-cream)]"
              >
                import json
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
            </div>
            <span className="text-[var(--color-sprout-muted)]" role="status" aria-live="polite">
              {pip.statusMessage || snapshotStatus || `${sessions.length} logged locally`}
            </span>
          </div>

          {sessions.length > 0 ? (
            <ul className="space-y-1 text-[var(--color-sprout-muted)]">
              {sessions.slice(0, 4).map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-2 truncate">
                  <span className="truncate">
                    {row.intention || (row.mode === 'gentle_flow' ? 'gentle flow' : 'focus sprint')}
                  </span>
                  <span className="tabular-nums shrink-0">
                    {Math.max(1, Math.round(row.durationMs / 60000))}m
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[var(--color-sprout-muted)]">
              No blocks logged yet — start a focus sprint to grow your windowsill.
            </p>
          )}
        </footer>
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-3.5 py-2 text-xs bg-[var(--color-sprout-parchment)] text-[var(--color-sprout-ink)] border-2 border-[var(--color-sprout-border)] shadow-lg"
        >
          <span>{toast.message}</span>
          {toast.undoState && (
            <button
              type="button"
              onClick={handleUndoReset}
              className="px-2 py-0.5 font-semibold bg-[var(--color-sprout-sun)] text-[#1F1814] border border-[var(--color-sprout-border)]"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </main>
  );
}
