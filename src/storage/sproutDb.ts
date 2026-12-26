import type { TimerMode } from '../workers/timer.worker.ts';

export interface SessionRecord {
  id: string;
  mode: TimerMode;
  intention: string;
  pauseNote: string;
  durationMs: number;
  graceUsedCount: number;
  completedAt: number;
}

export interface SproutSnapshot {
  version: 1;
  exportedAt: number;
  preferences: {
    use24Hour: boolean;
    selectedMinutes: number;
    useCustom: boolean;
    customMinutes: string;
    customBreakMinutes?: string;
    autoStartBreak?: boolean;
    intention: string;
    darkMode?: boolean;
  };
  sessions: SessionRecord[];
}

const DB_NAME = 'sproutdesk_local';
const DB_VERSION = 1;
const STORE_NAME = 'sessions';
const PREFS_KEY = 'sproutdesk_prefs_v1';

export const DEFAULT_PREFS: SproutSnapshot['preferences'] = {
  use24Hour: false,
  selectedMinutes: 25,
  useCustom: false,
  customMinutes: '35',
  customBreakMinutes: '10',
  autoStartBreak: false,
  intention: 'finish one problem set',
  darkMode: false
};

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('completedAt', 'completedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadPreferences(): SproutSnapshot['preferences'] {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_PREFS;
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<SproutSnapshot['preferences']>;
    return {
      use24Hour: Boolean(parsed.use24Hour),
      selectedMinutes:
        typeof parsed.selectedMinutes === 'number' && parsed.selectedMinutes > 0
          ? parsed.selectedMinutes
          : DEFAULT_PREFS.selectedMinutes,
      useCustom: Boolean(parsed.useCustom),
      customMinutes:
        typeof parsed.customMinutes === 'string' && parsed.customMinutes.trim()
          ? parsed.customMinutes
          : DEFAULT_PREFS.customMinutes,
      customBreakMinutes:
        typeof parsed.customBreakMinutes === 'string' && parsed.customBreakMinutes.trim()
          ? parsed.customBreakMinutes
          : DEFAULT_PREFS.customBreakMinutes,
      autoStartBreak: Boolean(parsed.autoStartBreak),
      intention:
        typeof parsed.intention === 'string'
          ? parsed.intention
          : DEFAULT_PREFS.intention,
      darkMode: Boolean(parsed.darkMode)
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: SproutSnapshot['preferences']): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota or private-mode errors
  }
}

export async function recordSession(record: SessionRecord): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
  db.close();
}

export async function listSessions(limit = 50): Promise<SessionRecord[]> {
  const db = await openDb();
  if (!db) return [];
  const rows = await new Promise<SessionRecord[]>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as SessionRecord[]) ?? []);
    req.onerror = () => resolve([]);
  });
  db.close();
  return rows.sort((a, b) => b.completedAt - a.completedAt).slice(0, limit);
}

export function buildSnapshot(
  preferences: SproutSnapshot['preferences'],
  sessions: SessionRecord[],
  exportedAt = Date.now()
): SproutSnapshot {
  return {
    version: 1,
    exportedAt,
    preferences,
    sessions
  };
}

export function parseSnapshot(rawJson: string): SproutSnapshot {
  const parsed = JSON.parse(rawJson) as Partial<SproutSnapshot>;
  if (parsed.version !== 1 || !Array.isArray(parsed.sessions)) {
    throw new Error('Invalid SproutDesk snapshot format');
  }

  const sessions: SessionRecord[] = parsed.sessions
    .filter((item): item is SessionRecord =>
      Boolean(
        item &&
          typeof item.id === 'string' &&
          (item.mode === 'focus_sprint' || item.mode === 'gentle_flow') &&
          typeof item.completedAt === 'number'
      )
    )
    .map((item) => ({
      id: item.id,
      mode: item.mode,
      intention: typeof item.intention === 'string' ? item.intention : '',
      pauseNote: typeof item.pauseNote === 'string' ? item.pauseNote : '',
      durationMs: typeof item.durationMs === 'number' ? Math.max(0, item.durationMs) : 0,
      graceUsedCount:
        typeof item.graceUsedCount === 'number' ? Math.max(0, item.graceUsedCount) : 0,
      completedAt: item.completedAt
    }));

  const prefs = parsed.preferences ?? DEFAULT_PREFS;
  return {
    version: 1,
    exportedAt: typeof parsed.exportedAt === 'number' ? parsed.exportedAt : Date.now(),
    preferences: {
      use24Hour: Boolean(prefs.use24Hour),
      selectedMinutes:
        typeof prefs.selectedMinutes === 'number' && prefs.selectedMinutes > 0
          ? prefs.selectedMinutes
          : DEFAULT_PREFS.selectedMinutes,
      useCustom: Boolean(prefs.useCustom),
      customMinutes:
        typeof prefs.customMinutes === 'string' && prefs.customMinutes.trim()
          ? prefs.customMinutes
          : DEFAULT_PREFS.customMinutes,
      customBreakMinutes:
        typeof prefs.customBreakMinutes === 'string' && prefs.customBreakMinutes.trim()
          ? prefs.customBreakMinutes
          : DEFAULT_PREFS.customBreakMinutes,
      autoStartBreak: Boolean(prefs.autoStartBreak),
      intention: typeof prefs.intention === 'string' ? prefs.intention : DEFAULT_PREFS.intention,
      darkMode: Boolean(prefs.darkMode)
    },
    sessions
  };
}

export async function importSnapshot(snapshot: SproutSnapshot): Promise<number> {
  savePreferences(snapshot.preferences);
  const db = await openDb();
  if (!db || snapshot.sessions.length === 0) {
    db?.close();
    return snapshot.sessions.length;
  }

  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const row of snapshot.sessions) {
      store.put(row);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
  db.close();
  return snapshot.sessions.length;
}
