import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { SproutAudioEngine, type AmbientSoundKind } from './audio/sproutAudio.ts';
import { WindowsillCanvas, type SceneInteraction } from './components/WindowsillCanvas.tsx';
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
  { label: '15/5', minutes: 15, breakMinutes: 5 },
  { label: '25/5', minutes: 25, breakMinutes: 5 },
  { label: '45/10', minutes: 45, breakMinutes: 10 },
  { label: '50/10', minutes: 50, breakMinutes: 10 },
  { label: '52/17', minutes: 52, breakMinutes: 17 }
] as const;

const TIMER_STORAGE_KEY = 'sproutdesk_timer_v1';

function loadSavedTimer(): TimerState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TimerState>;
    if (!parsed || typeof parsed.status !== 'string' || typeof parsed.mode !== 'string') {
      return null;
    }
    return {
      mode: parsed.mode === 'gentle_flow' ? 'gentle_flow' : parsed.mode === 'break' ? 'break' : 'focus_sprint',
      status:
        parsed.status === 'running' || parsed.status === 'paused' || parsed.status === 'completed'
          ? parsed.status
          : 'idle',
      remainingMs: typeof parsed.remainingMs === 'number' ? Math.max(0, parsed.remainingMs) : 25 * 60 * 1000,
      elapsedFlowMs: typeof parsed.elapsedFlowMs === 'number' ? Math.max(0, parsed.elapsedFlowMs) : 0,
      targetEndTimestamp:
        typeof parsed.targetEndTimestamp === 'number' ? parsed.targetEndTimestamp : null,
      graceUsedCount: typeof parsed.graceUsedCount === 'number' ? Math.max(0, parsed.graceUsedCount) : 0,
      pauseNote: typeof parsed.pauseNote === 'string' ? parsed.pauseNote : ''
    };
  } catch {
    return null;
  }
}

function saveTimerState(state: TimerState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

const AMBIENT_OPTIONS: ReadonlyArray<{ kind: AmbientSoundKind; label: string }> = [
  { kind: 'off', label: 'Quiet' },
  { kind: 'rain', label: 'Open rain' },
  { kind: 'rain_closed', label: 'Closed rain' },
  { kind: 'brown', label: 'Warm hum' }
];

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

  const [timer, setTimer] = useState<TimerState>(() => loadSavedTimer() ?? createInitialTimerState('focus_sprint'));
  const [selectedMinutes, setSelectedMinutes] = useState<number>(initialPrefs.selectedMinutes);
  const [customMinutes, setCustomMinutes] = useState<string>(initialPrefs.customMinutes);
  const [customBreakMinutes, setCustomBreakMinutes] = useState<string>(initialPrefs.customBreakMinutes ?? '10');
  const [useCustom, setUseCustom] = useState<boolean>(initialPrefs.useCustom);
  const [intention, setIntention] = useState<string>(initialPrefs.intention);
  const [pauseNoteInput, setPauseNoteInput] = useState<string>('');
  const [use24Hour, setUse24Hour] = useState<boolean>(initialPrefs.use24Hour);
  const [darkMode, setDarkMode] = useState<boolean>(() => Boolean(initialPrefs.darkMode));
  const [autoStartBreak, setAutoStartBreak] = useState<boolean>(() => Boolean(initialPrefs.autoStartBreak));
  const autoBreakTriggeredRef = useRef<boolean>(false);
  const [nowLabel, setNowLabel] = useState<string>(() => formatNowLabel(initialPrefs.use24Hour));
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [snapshotStatus, setSnapshotStatus] = useState<string>('');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [sceneNote, setSceneNote] = useState<{ kind: SceneInteraction['kind']; text: string } | null>(
    null
  );
  const sceneNoteTimerRef = useRef<number | null>(null);
  const [ambient, setAmbient] = useState<AmbientSoundKind>('off');
  const [volume, setVolume] = useState<number>(0.35);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);

  const customValidationError = useMemo(() => {
    if (!useCustom) return '';
    const trimmed = customMinutes.trim();
    if (!trimmed) return 'Pick a length between 1 and 240 minutes.';
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 240) {
      return 'Pick a whole number between 1 and 240 minutes.';
    }
    return '';
  }, [useCustom, customMinutes]);

  const customBreakValidationError = useMemo(() => {
    if (!useCustom) return '';
    const trimmed = customBreakMinutes.trim();
    if (!trimmed) return 'Pick a break between 1 and 90 minutes.';
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 90) {
      return 'Pick a whole break between 1 and 90 minutes.';
    }
    return '';
  }, [useCustom, customBreakMinutes]);

  const activePresetBreak = useMemo(() => {
    if (useCustom) {
      const parsed = Number.parseInt(customBreakMinutes, 10);
      return Number.isInteger(parsed) && parsed >= 1 && parsed <= 90 ? parsed : 10;
    }
    return SPRINT_PRESETS.find((p) => p.minutes === selectedMinutes)?.breakMinutes ?? 5;
  }, [useCustom, customBreakMinutes, selectedMinutes]);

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

  const timerRef = useRef<TimerState>(timer);
  timerRef.current = timer;

  useEffect(() => {
    const flush = () => {
      saveTimerState(timerRef.current);
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
    };
  }, []);

  useEffect(() => {
    savePreferences({
      use24Hour,
      selectedMinutes,
      useCustom,
      customMinutes,
      customBreakMinutes,
      autoStartBreak,
      intention,
      darkMode
    });
  }, [
    use24Hour,
    selectedMinutes,
    useCustom,
    customMinutes,
    customBreakMinutes,
    autoStartBreak,
    intention,
    darkMode
  ]);

  useEffect(() => {
    void listSessions(12)
      .then((rows) => setSessions(rows))
      .catch(() => setSnapshotStatus('Local storage is unavailable in this browser mode'));
  }, []);

  useEffect(() => {
    const worker = new Worker(new URL('./workers/timer.worker.ts', import.meta.url), {
      type: 'module'
    });
    workerRef.current = worker;
    const saved = loadSavedTimer();
    if (saved && saved.status !== 'idle') {
      worker.postMessage({ type: 'restore', state: saved, nowMs: Date.now() });
    }

    const onMessage = (event: MessageEvent<{ type: string; state?: TimerState }>) => {
      if (event.data?.type === 'state' && event.data.state) {
        const next = event.data.state;
        const prev = timerRef.current;
        const isTransition =
          prev.status !== next.status ||
          prev.mode !== next.mode ||
          prev.targetEndTimestamp !== next.targetEndTimestamp ||
          prev.pauseNote !== next.pauseNote ||
          (next.status !== 'running' && prev.remainingMs !== next.remainingMs);
        setTimer(next);
        if (isTransition) {
          saveTimerState(next);
        }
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

  const parsedCustomBreakMinutes = Math.max(
    1,
    Math.min(60, Number.parseInt(customBreakMinutes, 10) || 10)
  );
  const presetBreakMinutes =
    SPRINT_PRESETS.find((p) => p.minutes === selectedMinutes)?.breakMinutes ?? 5;
  const breakMinutes = useCustom ? parsedCustomBreakMinutes : presetBreakMinutes;
  const breakDurationMs = breakMinutes * 60 * 1000;

  const send = useCallback((cmd: WorkerCommand) => {
    if (workerRef.current) {
      workerRef.current.postMessage(cmd);
      return;
    }
    setTimer((prev) => {
      const next = stepTimerState(prev, cmd);
      saveTimerState(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (timer.status === 'running') {
      recordedCompletionRef.current = false;
      if (timer.mode === 'focus_sprint') autoBreakTriggeredRef.current = false;
      return;
    }
    if (timer.status !== 'completed' || recordedCompletionRef.current) return;
    recordedCompletionRef.current = true;
    audioRef.current?.playBellChime();

    if (timer.mode === 'break') {
      showToast('Break finished — ready when you are');
      return;
    }

    const record: SessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mode: timer.mode,
      intention: intention.trim(),
      pauseNote: (pauseNoteInput.trim() || timer.pauseNote).trim(),
      durationMs: timer.mode === 'gentle_flow' ? timer.elapsedFlowMs : durationMs,
      graceUsedCount: timer.graceUsedCount,
      completedAt: Date.now()
    };
    setPauseNoteInput('');

    void recordSession(record)
      .then(() => listSessions(12).then((rows) => setSessions(rows)))
      .catch(() => setSnapshotStatus('Block finished, but local storage could not be updated'));

    if (timer.mode === 'focus_sprint' && autoStartBreak && !autoBreakTriggeredRef.current) {
      autoBreakTriggeredRef.current = true;
      const breakMs = Math.max(1, activePresetBreak) * 60 * 1000;
      send({ type: 'start', mode: 'break', durationMs: breakMs });
      showToast(`Break started (${activePresetBreak}m)`);
    }
  }, [
    timer.status,
    timer.mode,
    timer.pauseNote,
    timer.elapsedFlowMs,
    timer.graceUsedCount,
    intention,
    pauseNoteInput,
    durationMs,
    autoStartBreak,
    activePresetBreak,
    send,
    showToast
  ]);

  const handleReset = useCallback(() => {
    audioRef.current?.playUiClick('reset');
    if (timer.status === 'running' || timer.status === 'paused') {
      const now = Date.now();
      const snapshotState: TimerState =
        timer.status === 'running'
          ? stepTimerState(timer, { type: 'tick', nowMs: now })
          : { ...timer };
      send({ type: 'reset', mode: timer.mode });
      showToast('Timer reset', snapshotState);
      return;
    }
    send({ type: 'reset', mode: timer.mode });
  }, [timer, send, showToast]);

  const handleUndoReset = useCallback(() => {
    if (!toast?.undoState) return;
    audioRef.current?.playUiClick('confirm');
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
      audioRef.current?.playDeskTap('cloche');
      send({ type: 'pause', pauseNote: pauseNoteInput });
      return;
    }
    if (timer.status === 'paused') {
      audioRef.current?.playDeskTap('start');
      send({ type: 'resume' });
      return;
    }
    audioRef.current?.playDeskTap('start');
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
    audioRef.current?.playUiClick('toggle');
    send({ type: 'reset', mode });
  };

  const selectPresetMinutes = (minutes: number) => {
    audioRef.current?.playUiClick('chip');
    setUseCustom(false);
    setSelectedMinutes(minutes);
    if (timer.status === 'completed') {
      send({ type: 'reset', mode: 'focus_sprint' });
    }
  };

  const selectAmbient = (next: AmbientSoundKind) => {
    audioRef.current?.playUiClick('chip');
    setAmbient(next);
    audioRef.current?.setAmbient(next);
  };

  const updateVolume = (nextVolume: number) => {
    setVolume(nextVolume);
    audioRef.current?.setVolume(nextVolume);
  };

  useEffect(() => {
    return () => {
      if (sceneNoteTimerRef.current !== null) {
        window.clearTimeout(sceneNoteTimerRef.current);
      }
    };
  }, []);

  const handleSceneInteract = useCallback((interaction: SceneInteraction) => {
    if (sceneNoteTimerRef.current !== null) {
      window.clearTimeout(sceneNoteTimerRef.current);
      sceneNoteTimerRef.current = null;
    }

    const showNote = (text: string, autoClearMs: number | null) => {
      setSceneNote({ kind: interaction.kind, text });
      if (autoClearMs !== null) {
        sceneNoteTimerRef.current = window.setTimeout(() => {
          setSceneNote(null);
          sceneNoteTimerRef.current = null;
        }, autoClearMs);
      }
    };

    switch (interaction.kind) {
      case 'plant':
        return;
      case 'hoodie':
        showNote(
          interaction.worn
            ? "it's cold, stay warm, okii?"
            : 'draped the hoodie back over the chair',
          5000
        );
        return;
      case 'cat':
        audioRef.current?.playPspsps();
        showNote('pspspsps — the white cat leans in and purrs', 5000);
        return;
      case 'mug':
        audioRef.current?.playWarmSip();
        showNote('*sip* warm hot chocolate, cozy & steady', 4500);
        return;
      case 'lamp':
        audioRef.current?.playLampSwitch();
        if (!interaction.lampOn) {
          showNote(
            interaction.isNight
              ? 'lamp off — the night sky is clearer now'
              : 'lamp clicked off — switch to Lamp mode to stargaze',
            5000
          );
        } else {
          showNote('warm desk lamp back on', 4000);
        }
        return;
      case 'bookshelf':
        audioRef.current?.playPageTurn();
        showNote(
          'once upon a time in a wide meowey world, there lived a white cat who watched as you did what you liked bwehehehe',
          null
        );
        return;
    }
  }, []);

  const handleExportSnapshot = async () => {
    try {
      const allSessions = await listSessions(500);
      const snapshot = buildSnapshot(
        {
          use24Hour,
          selectedMinutes,
          useCustom,
          customMinutes,
          customBreakMinutes,
          autoStartBreak,
          intention,
          darkMode
        },
        allSessions
      );
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `sproutdesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      const msg = `Saved ${allSessions.length} ${allSessions.length === 1 ? 'block' : 'blocks'}`;
      setSnapshotStatus(msg);
      showToast(msg);
    } catch {
      const msg = 'Could not save backup';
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
        const msg = 'Please choose a .json backup file';
        setSnapshotStatus(msg);
        showToast(msg);
        return;
      }
      if (file.size > MAX_IMPORT_BYTES) {
        const msg = 'Backup file is too large (max 1 MB)';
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
      if (typeof snapshot.preferences.customBreakMinutes === 'string') {
        setCustomBreakMinutes(snapshot.preferences.customBreakMinutes);
      }
      if (typeof snapshot.preferences.autoStartBreak === 'boolean') {
        setAutoStartBreak(snapshot.preferences.autoStartBreak);
      }
      setIntention(snapshot.preferences.intention);
      if (typeof snapshot.preferences.darkMode === 'boolean') {
        setDarkMode(snapshot.preferences.darkMode);
      }
      const rows = await listSessions(12);
      setSessions(rows);
      const msg = `Restored ${count} ${count === 1 ? 'block' : 'blocks'}`;
      setSnapshotStatus(msg);
      showToast(msg);
    } catch {
      const msg = 'That file does not look like a SproutDesk backup';
      setSnapshotStatus(msg);
      showToast(msg);
    } finally {
      event.target.value = '';
    }
  };

  const blockCountLabel = `${sessions.length} ${sessions.length === 1 ? 'block' : 'blocks'} tended`;

  return (
    <main
      data-theme={darkMode ? 'dark' : 'light'}
      className="min-h-svh overflow-x-clip bg-[var(--color-sprout-soil)] text-[var(--color-sprout-parchment)] flex items-center justify-center p-3 sm:p-6"
    >
      <section className="sprout-paper-surface w-full max-w-[1380px] mx-auto text-[var(--color-sprout-ink)] border-2 border-[var(--color-sprout-border)] p-4 sm:p-6 lg:p-8 space-y-5 shadow-[4px_4px_0_var(--color-sprout-shadow)]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-sprout-border-soft)] pb-3">
          <div className="min-w-0">
            <h1 className="sprout-font-display text-2xl sm:text-3xl font-bold tracking-tight leading-none">
              SproutDesk
            </h1>
            <p className="text-sm text-[var(--color-sprout-muted)] mt-1">
              a quiet windowsill that stays on your device
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-sm shrink-0">
            <span className="sprout-font-mono tabular-nums whitespace-nowrap pr-1 text-[var(--color-sprout-muted)]">
              {nowLabel}
            </span>
            <button
              type="button"
              onClick={() => {
                audioRef.current?.playUiClick('soft');
                setDarkMode((v) => !v);
              }}
              aria-label={darkMode ? 'Switch to daylight desk' : 'Switch to lamp-lit desk'}
              className="sprout-tab-quiet px-2.5 py-1 bg-[var(--color-sprout-cream)]"
            >
              {darkMode ? 'Day' : 'Lamp'}
            </button>
            <button
              type="button"
              onClick={() => {
                audioRef.current?.playUiClick('soft');
                setUse24Hour((v) => !v);
              }}
              className="sprout-tab-quiet px-2.5 py-1 bg-[var(--color-sprout-cream)]"
            >
              {use24Hour ? '24h' : '12h'}
            </button>
            <button
              type="button"
              onClick={() => {
                audioRef.current?.playUiClick('soft');
                void pip.togglePip();
              }}
              className="sprout-tab-quiet px-2.5 py-1 bg-[var(--color-sprout-cream)]"
            >
              {pip.activeKind === 'none' ? 'Float' : 'Dock'}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
        <div ref={stageRef}>
          <WindowsillCanvas
            mode={timer.mode === 'gentle_flow' ? 'gentle_flow' : 'focus_sprint'}
            status={timer.status}
            progress={progress}
            paused={timer.status === 'paused'}
            ambient={ambient}
            darkMode={darkMode}
            onMeow={() => audioRef.current?.playSoftMeow()}
            onInteract={handleSceneInteract}
          />
        </div>

            {sceneNote && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-sm bg-[var(--color-sprout-cream)] border border-[var(--color-sprout-border-soft)] text-[var(--color-sprout-ink)]"
              >
                <p
                  className={
                    sceneNote.kind === 'bookshelf'
                      ? 'sprout-font-display italic leading-relaxed'
                      : 'leading-snug'
                  }
                >
                  {sceneNote.text}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    audioRef.current?.playUiClick('soft');
                    setSceneNote(null);
                  }}
                  aria-label="Dismiss windowsill note"
                  className="text-xs text-[var(--color-sprout-muted)] hover:text-[var(--color-sprout-ink)] shrink-0 px-1"
                >
                  close
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-sprout-muted)] pt-1">
              <span>
                Tap plant, hoodie, cat, mug, lamp, or books · Space to start/pause · R to reset
              </span>
              <span role="status" aria-live="polite">
                {pip.statusMessage || snapshotStatus || blockCountLabel}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3.5 bg-[var(--color-sprout-cream)]/60 border border-[var(--color-sprout-border-soft)] p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => switchMode('focus_sprint')}
              className={`sprout-tab-quiet px-3.5 py-1.5 text-sm font-medium ${
                timer.mode === 'focus_sprint'
                  ? 'bg-[var(--color-sprout-primary)] text-[var(--color-sprout-primary-ink)] border-[var(--color-sprout-border)]'
                  : 'bg-[var(--color-sprout-cream)]'
              }`}
            >
              Focus Sprint
            </button>
            <button
              type="button"
              onClick={() => switchMode('gentle_flow')}
              className={`sprout-tab-quiet px-3.5 py-1.5 text-sm font-medium ${
                timer.mode === 'gentle_flow'
                  ? 'bg-[var(--color-sprout-primary)] text-[var(--color-sprout-primary-ink)] border-[var(--color-sprout-border)]'
                  : 'bg-[var(--color-sprout-cream)]'
              }`}
            >
              Gentle Flow
            </button>
          </div>

          <div
            className="sprout-font-mono text-4xl sm:text-5xl font-bold tracking-tight tabular-nums"
            aria-live="off"
          >
            {clockText}
          </div>
        </div>

        {timer.mode === 'focus_sprint' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {SPRINT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => selectPresetMinutes(preset.minutes)}
                  className={`sprout-tab-quiet px-3 py-1 sprout-font-mono ${
                    !useCustom && selectedMinutes === preset.minutes
                      ? 'bg-[var(--color-sprout-sun)] text-[var(--color-sprout-sun-ink)] font-semibold border-[var(--color-sprout-border)]'
                      : 'bg-[var(--color-sprout-cream)]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <label className="flex items-center gap-2 min-h-[40px] pl-1">
                <input
                  type="checkbox"
                  checked={useCustom}
                  onChange={(e) => {
                    audioRef.current?.playUiClick('toggle');
                    setUseCustom(e.target.checked);
                    if (timer.status === 'completed') {
                      send({ type: 'reset', mode: 'focus_sprint' });
                    }
                  }}
                  className="w-4 h-4 accent-[var(--color-sprout-primary)]"
                />
                <span>Custom</span>
                <input
                  type="number"
                  inputMode="numeric"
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
                  className={`w-20 min-h-[40px] px-2.5 py-1 text-base sprout-font-mono border bg-[var(--color-sprout-input)] tabular-nums ${
                    customValidationError
                      ? 'border-[var(--color-sprout-danger)]'
                      : 'border-[var(--color-sprout-border-soft)]'
                  }`}
                />
                <span className="text-[var(--color-sprout-muted)]">break</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={90}
                  value={customBreakMinutes}
                  onChange={(e) => setCustomBreakMinutes(e.target.value)}
                  aria-label="Custom break minutes"
                  aria-invalid={Boolean(customBreakValidationError)}
                  className={`w-16 min-h-[40px] px-2.5 py-1 text-base sprout-font-mono border bg-[var(--color-sprout-input)] tabular-nums ${
                    customBreakValidationError
                      ? 'border-[var(--color-sprout-danger)]'
                      : 'border-[var(--color-sprout-border-soft)]'
                  }`}
                />
              </label>
            </div>
            <p className="text-xs text-[var(--color-sprout-muted)]">
              Planned break after this sprint: {activePresetBreak} min
            </p>
            {(customValidationError || customBreakValidationError) && (
              <p className="text-sm text-[var(--color-sprout-danger)]" role="alert">
                {customValidationError || customBreakValidationError}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-2 text-sm">
            {STARTER_INTENTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  audioRef.current?.playUiClick('chip');
                  setIntention(item);
                }}
                className="sprout-tab-quiet px-3 py-1 bg-[var(--color-sprout-cream)] text-left"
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
            className="w-full min-h-[44px] px-3 py-2 text-base border border-[var(--color-sprout-border-soft)] bg-[var(--color-sprout-input)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {timer.status !== 'running' ? (
              <button
                type="button"
                onClick={toggleRun}
                aria-keyshortcuts="Space"
                className="sprout-btn px-6 py-2.5 text-base font-semibold bg-[var(--color-sprout-primary)] text-[var(--color-sprout-primary-ink)]"
              >
                {timer.status === 'paused' ? 'Resume' : 'Start'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playDeskTap('cloche');
                  send({ type: 'pause', pauseNote: pauseNoteInput });
                }}
                aria-keyshortcuts="Space"
                className="sprout-btn px-6 py-2.5 text-base font-semibold bg-[var(--color-sprout-accent)] text-[var(--color-sprout-primary-ink)]"
              >
                Cloche Pause
              </button>
            )}

            {timer.mode === 'focus_sprint' && (
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playUiClick('confirm');
                  send({ type: 'add_grace', minutes: 5 });
                  showToast('+5 min added');
                }}
                className="sprout-tab-quiet min-h-[44px] px-4 py-2 text-sm font-medium bg-[var(--color-sprout-sun)] text-[var(--color-sprout-sun-ink)] border-[var(--color-sprout-border)]"
              >
                +5 min
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              aria-keyshortcuts="r"
              className="sprout-tab-quiet min-h-[44px] px-4 py-2 text-sm bg-[var(--color-sprout-cream)]"
            >
              Reset
            </button>

            {timer.mode === 'break' && (
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playUiClick('confirm');
                  send({ type: 'start', mode: 'focus_sprint', durationMs });
                  showToast('Next sprint started');
                }}
                className="sprout-tab-quiet min-h-[44px] px-4 py-2 text-sm bg-[var(--color-sprout-cream)]"
              >
                Skip break
              </button>
            )}

            {timer.mode === 'focus_sprint' && timer.status === 'completed' && !autoStartBreak && (
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playDeskTap('start');
                  send({ type: 'start', mode: 'break', durationMs: breakDurationMs });
                  showToast(`${breakMinutes}-minute break started`);
                }}
                className="sprout-tab-active min-h-[44px] px-4 py-2 text-sm"
              >
                Start break ({breakMinutes}m)
              </button>
            )}

            <label className="flex items-center gap-2 min-h-[36px] px-2 text-sm text-[var(--color-sprout-muted)]">
              <input
                type="checkbox"
                checked={autoStartBreak}
                onChange={(e) => {
                  audioRef.current?.playUiClick('toggle');
                  setAutoStartBreak(e.target.checked);
                }}
                className="w-4 h-4 accent-[var(--color-sprout-primary)]"
              />
              <span>Auto-start break</span>
            </label>
          </div>

          <span className="hidden sm:inline text-sm text-[var(--color-sprout-muted)]">
            Space to start or pause, R to reset
          </span>
        </div>

        {timer.status === 'paused' && (
          <div className="p-3.5 bg-[var(--color-sprout-cream)] border border-[var(--color-sprout-border-soft)] text-sm space-y-2">
            <p className="font-semibold">
              Resting under the glass cloche. Pick up whenever you&apos;re ready.
            </p>
            <input
              type="text"
              value={pauseNoteInput}
              onChange={(e) => setPauseNoteInput(e.target.value)}
              placeholder="optional one-line note (chai, stretch, call)..."
              aria-label="Pause note"
              className="w-full min-h-[42px] px-3 py-1.5 text-base border border-[var(--color-sprout-border-soft)] bg-[var(--color-sprout-input)]"
            />
            {timer.mode === 'gentle_flow' && (
              <p className="text-[var(--color-sprout-muted)]">
                Suggested rest: ~{recommendRestMinutes(timer.elapsedFlowMs)} min
              </p>
            )}
          </div>
        )}

        {timer.mode === 'gentle_flow' && timer.elapsedFlowMs >= GENTLE_FLOW_NUDGE_MS && (
          <p className="text-sm text-[var(--color-sprout-danger)] font-medium">
            90m soft nudge: whenever you step away, ~{recommendRestMinutes(timer.elapsedFlowMs)} min
            rest fits this block.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 text-sm pt-1 border-t border-[var(--color-sprout-border-soft)]">
          {AMBIENT_OPTIONS.map((opt) => (
            <button
              key={opt.kind}
              type="button"
              onClick={() => selectAmbient(opt.kind)}
              className={`sprout-tab-quiet px-3 py-1 ${
                ambient === opt.kind
                  ? 'bg-[var(--color-sprout-sun)] text-[var(--color-sprout-sun-ink)] font-medium border-[var(--color-sprout-border)]'
                  : 'bg-[var(--color-sprout-cream)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <label className="flex items-center gap-2 min-h-[36px] px-1">
            <span className="text-[var(--color-sprout-muted)]">Level</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => updateVolume(Number.parseFloat(e.target.value))}
              aria-label="Ambient sound level"
              className="w-24 accent-[var(--color-sprout-primary)]"
            />
          </label>
          <button
            type="button"
            onClick={() => audioRef.current?.playBellChime()}
            className="sprout-tab-quiet px-3 py-1 bg-[var(--color-sprout-cream)]"
          >
            Chime
          </button>
        </div>

          </div>
        </div>

        <footer className="border-t border-[var(--color-sprout-border-soft)] pt-3 text-sm">
          <details className="group">
            <summary
              onClick={() => audioRef.current?.playUiClick('soft')}
              className="flex flex-wrap items-center justify-between gap-2 cursor-pointer list-none min-h-[36px] text-[var(--color-sprout-muted)]"
            >
              <span className="font-medium text-[var(--color-sprout-ink)]">
                Garden log &amp; backup
              </span>
              <span role="status" aria-live="polite">
                {pip.statusMessage || snapshotStatus || blockCountLabel}
              </span>
            </summary>

            <div className="pt-3 space-y-3">
              {sessions.length > 0 ? (
                <ul className="space-y-1.5 text-[var(--color-sprout-muted)]">
                  {sessions.slice(0, 6).map((row) => (
                    <li key={row.id} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[var(--color-sprout-ink)]">
                          {row.intention ||
                            (row.mode === 'gentle_flow' ? 'Gentle Flow' : 'Focus Sprint')}
                        </span>
                        <span className="sprout-font-mono tabular-nums shrink-0">
                          {Math.max(1, Math.round(row.durationMs / 60000))}m
                        </span>
                      </div>
                      {row.pauseNote && (
                        <p className="text-xs truncate pl-2 border-l border-[var(--color-sprout-border-soft)] text-[var(--color-sprout-muted)]">
                          paused: {row.pauseNote}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[var(--color-sprout-muted)]">
                  No blocks tended yet. Start a focus sprint to grow your windowsill.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    audioRef.current?.playUiClick('soft');
                    void handleExportSnapshot();
                  }}
                  className="sprout-tab-quiet px-3 py-1 bg-[var(--color-sprout-cream)]"
                >
                  Save backup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioRef.current?.playUiClick('soft');
                    fileInputRef.current?.click();
                  }}
                  className="sprout-tab-quiet px-3 py-1 bg-[var(--color-sprout-cream)]"
                >
                  Restore backup
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleImportFile(e)}
                  className="hidden"
                />
              </div>
            </div>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 mt-2.5 border-t border-[var(--color-sprout-border-soft)] text-xs text-[var(--color-sprout-muted)]">
            <span>Free &amp; local-first · no paywalls</span>
            <a
              href="https://ko-fi.com/veilscdp"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                audioRef.current?.playSoftMeow();
                audioRef.current?.playUiClick('soft');
              }}
              className="sprout-tab-quiet inline-flex items-center gap-1.5 px-3 py-1 bg-[var(--color-sprout-sun)] text-[var(--color-sprout-sun-ink)] border-[var(--color-sprout-border)] font-medium no-underline hover:brightness-95"
            >
              <span aria-hidden="true">🐾</span>
              <span>Tip jar · Ko-fi</span>
            </a>
          </div>
        </footer>
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 text-sm bg-[var(--color-sprout-parchment)] text-[var(--color-sprout-ink)] border-2 border-[var(--color-sprout-border)] shadow-[3px_3px_0_var(--color-sprout-border)]"
        >
          <span>{toast.message}</span>
          {toast.undoState && (
            <button
              type="button"
              onClick={handleUndoReset}
              className="sprout-tab-quiet px-3 py-1 font-semibold bg-[var(--color-sprout-sun)] text-[var(--color-sprout-sun-ink)] border-[var(--color-sprout-border)]"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </main>
  );
}