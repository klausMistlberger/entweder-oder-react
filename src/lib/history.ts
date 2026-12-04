import { filledValues } from './decision';

export type HistoryEntry = {
  key: string;
  label: string;
  count: number;
  lastUsed: number;
};
export type HistoryStorage = Pick<Storage, 'getItem' | 'setItem'>;
export type QuickAddItem = { key: string; label: string };

export const HISTORY_KEY = 'optionHistory';
export const HISTORY_LIMIT = 200;
export const QUICK_ADD_LIMIT = 6;

export const displayLabel = (label: string): string => {
  const [first = '', ...rest] = label;
  return first.toUpperCase() + rest.join('').toLowerCase();
};

const tidy = (value: string) =>
  value.normalize('NFC').trim().replace(/\s+/g, ' ');
const fold = (value: string) =>
  value.toUpperCase().toLowerCase().normalize('NFC');

export const historyKey = (value: string): string => {
  let key = displayLabel(tidy(value));
  for (let previous = ''; previous !== key;) {
    previous = key;
    key = fold(key);
  }
  return key;
};

export const rankHistory = (entries: readonly HistoryEntry[]): HistoryEntry[] =>
  [...entries].sort(
    (a, b) =>
      b.count - a.count ||
      b.lastUsed - a.lastUsed ||
      (a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
  );

export const recordUsage = (
  entries: readonly HistoryEntry[],
  values: readonly string[],
  now: number = Date.now(),
): HistoryEntry[] => {
  const spellings = new Map(
    filledValues(values).map((value) => [historyKey(value), value]),
  );
  const result = new Map(entries.map((entry) => [entry.key, entry]));
  for (const [key, label] of spellings) {
    const existing = result.get(key);
    result.set(
      key,
      existing
        ? { key, label, count: existing.count + 1, lastUsed: now }
        : { key, label, count: 1, lastUsed: now },
    );
  }
  return rankHistory([...result.values()]).slice(0, HISTORY_LIMIT);
};

export const removeEntry = (
  entries: readonly HistoryEntry[],
  key: string,
): HistoryEntry[] => entries.filter((entry) => entry.key !== key);

export const quickAddItems = (
  entries: readonly HistoryEntry[],
  values: readonly string[],
  limit: number = QUICK_ADD_LIMIT,
): QuickAddItem[] => {
  const present = new Set(filledValues(values).map(historyKey));
  return rankHistory(entries)
    .filter((entry) => !present.has(entry.key))
    .slice(0, limit)
    .map((entry) => ({ key: entry.key, label: displayLabel(entry.label) }));
};

export const loadHistory = (storage?: HistoryStorage): HistoryEntry[] => {
  try {
    const store = storage ?? window.localStorage;
    const raw = store.getItem(HISTORY_KEY);
    if (raw === null) return [];
    const data: unknown = JSON.parse(raw);
    if (
      typeof data !== 'object' ||
      data === null ||
      !('version' in data) ||
      data.version !== 1 ||
      !('entries' in data) ||
      !Array.isArray(data.entries)
    ) {
      return [];
    }
    const valid: HistoryEntry[] = [];
    const keys = new Set<string>();
    for (const entry of data.entries) {
      if (
        typeof entry !== 'object' ||
        entry === null ||
        !('label' in entry) ||
        typeof entry.label !== 'string' ||
        entry.label === '' ||
        entry.label.trim() !== entry.label ||
        !('key' in entry) ||
        typeof entry.key !== 'string' ||
        entry.key !== historyKey(entry.label) ||
        !('count' in entry) ||
        typeof entry.count !== 'number' ||
        !Number.isSafeInteger(entry.count) ||
        entry.count <= 0 ||
        !('lastUsed' in entry) ||
        typeof entry.lastUsed !== 'number' ||
        !Number.isFinite(entry.lastUsed) ||
        keys.has(entry.key)
      ) {
        continue;
      }
      keys.add(entry.key);
      valid.push({
        key: entry.key,
        label: entry.label,
        count: entry.count,
        lastUsed: entry.lastUsed,
      });
    }
    return rankHistory(valid).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
};

export const saveHistory = (
  entries: readonly HistoryEntry[],
  storage?: HistoryStorage,
): boolean => {
  try {
    (storage ?? window.localStorage).setItem(
      HISTORY_KEY,
      JSON.stringify({ version: 1, entries }),
    );
    return true;
  } catch {
    return false;
  }
};
