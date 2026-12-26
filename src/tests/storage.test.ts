import { describe, expect, it } from 'vitest';
import { buildSnapshot, DEFAULT_PREFS, parseSnapshot } from '../storage/sproutDb.ts';

describe('SproutDesk JSON snapshot helpers', () => {
  it('round-trips preferences and session records cleanly', () => {
    const snapshot = buildSnapshot(
      { ...DEFAULT_PREFS, use24Hour: true, customBreakMinutes: '12', autoStartBreak: true, intention: 'cs251 problem set' },
      [
        {
          id: 'sess-1',
          mode: 'focus_sprint',
          intention: 'cs251 problem set',
          pauseNote: 'chai break',
          durationMs: 25 * 60 * 1000,
          graceUsedCount: 1,
          completedAt: 1_700_000_000_000
        }
      ],
      1_700_000_001_000
    );

    const parsed = parseSnapshot(JSON.stringify(snapshot));
    expect(parsed.version).toBe(1);
    expect(parsed.preferences.use24Hour).toBe(true);
    expect(parsed.preferences.customBreakMinutes).toBe('12');
    expect(parsed.preferences.autoStartBreak).toBe(true);
    expect(parsed.sessions).toHaveLength(1);
    expect(parsed.sessions[0]?.pauseNote).toBe('chai break');
  });

  it('rejects malformed snapshot payloads', () => {
    expect(() => parseSnapshot('{"version":2,"sessions":[]}')).toThrow();
  });
});
