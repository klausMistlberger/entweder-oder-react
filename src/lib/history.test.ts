import { describe, expect, it, vi } from 'vitest';
import {
  HISTORY_KEY,
  HISTORY_LIMIT,
  displayLabel,
  historyKey,
  loadHistory,
  quickAddItems,
  rankHistory,
  recordUsage,
  removeEntry,
  saveHistory,
  type HistoryEntry,
  type HistoryStorage,
} from './history';

const memoryStorage = () => {
  const data = new Map<string, string>();
  const storage: HistoryStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
  return { data, storage };
};
const throwingStorage: HistoryStorage = {
  getItem: () => {
    throw new DOMException('denied', 'SecurityError');
  },
  setItem: () => {
    throw new DOMException('full', 'QuotaExceededError');
  },
};
const pizza: HistoryEntry = {
  key: 'pizza',
  label: 'Pizza',
  count: 1,
  lastUsed: 1,
};

describe('historyKey', () => {
  it.each([
    ['  Pizza   Hut ', 'pizza hut'],
    ['pizza hut', 'pizza hut'],
    ['Cafe\u0301', 'café'],
    ['Café', 'café'],
    ['ßeta', 'sseta'],
    ['SSeta', 'sseta'],
    ['sseta', 'sseta'],
  ])('normalizes %s to %s', (value, key) => {
    expect(historyKey(value)).toBe(key);
  });
  it.each([
    'ßeta',
    'istanbul',
    'éclair',
    '🍕 time',
    '7-Eleven',
    '\u0390',
    '\u0345eta',
    '\u1f80x',
    'a\u0345',
  ])(
    'keeps the identity of displayed and folded %s without locale methods',
    (value) => {
      const upper = vi.spyOn(String.prototype, 'toLocaleUpperCase');
      const lower = vi.spyOn(String.prototype, 'toLocaleLowerCase');
      expect(historyKey(displayLabel(value))).toBe(historyKey(value));
      expect(historyKey(historyKey(value))).toBe(historyKey(value));
      expect(upper).not.toHaveBeenCalled();
      expect(lower).not.toHaveBeenCalled();
    },
  );
});

describe('displayLabel', () => {
  it.each([
    ['pizza', 'Pizza'],
    ['PIZZA', 'Pizza'],
    ['pIZZA hUT', 'Pizza hut'],
    ['éclair', 'Éclair'],
    ['ßeta', 'SSeta'],
    ['🍕 time', '🍕 time'],
    ['7-Eleven', '7-eleven'],
    ['', ''],
    ['iPhone', 'Iphone'],
  ])('displays %s as %s', (value, expected) => {
    expect(displayLabel(value)).toBe(expected);
  });
});

describe('recordUsage', () => {
  it('counts expanded capital spellings once and keeps the last spelling', () => {
    const upper = vi.spyOn(String.prototype, 'toLocaleUpperCase');
    const lower = vi.spyOn(String.prototype, 'toLocaleLowerCase');
    expect(recordUsage([], ['ßeta', 'sseta'], 10)).toEqual([
      { key: 'sseta', label: 'sseta', count: 1, lastUsed: 10 },
    ]);
    expect(upper).not.toHaveBeenCalled();
    expect(lower).not.toHaveBeenCalled();
  });
  it('counts each distinct key once, ignoring empty values', () => {
    expect(
      recordUsage([], ['Pizza', 'PIZZA ', 'Sushi', ' \t ', ''], 10),
    ).toEqual([
      { key: 'pizza', label: 'PIZZA', count: 1, lastUsed: 10 },
      { key: 'sushi', label: 'Sushi', count: 1, lastUsed: 10 },
    ]);
  });
  it('increments existing counts and updates spelling and last use', () => {
    const first = recordUsage([], ['Pizza', 'Sushi'], 10);
    expect(recordUsage(first, [' pizza '], 20)).toEqual([
      { key: 'pizza', label: 'pizza', count: 2, lastUsed: 20 },
      { key: 'sushi', label: 'Sushi', count: 1, lastUsed: 10 },
    ]);
    expect(first[0]).toEqual({
      key: 'pizza',
      label: 'Pizza',
      count: 1,
      lastUsed: 10,
    });
  });
  it('keeps the new value and evicts the oldest ranked entry at the limit', () => {
    const entries = Array.from({ length: HISTORY_LIMIT }, (_, i) => ({
      key: `option${i}`,
      label: `option${i}`,
      count: 1,
      lastUsed: i,
    }));
    const result = recordUsage(entries, ['New'], HISTORY_LIMIT);
    expect(result).toHaveLength(200);
    expect(result[0]).toEqual({
      key: 'new',
      label: 'New',
      count: 1,
      lastUsed: 200,
    });
    expect(result.map((entry) => entry.key)).not.toContain('option0');
    expect(result).toContainEqual(entries[1]);
  });
});

describe('rankHistory', () => {
  it('sorts by count, recency, then key without mutating the input', () => {
    const entries = [
      { key: 'a', label: 'a', count: 1, lastUsed: 1 },
      { key: 'c', label: 'c', count: 1, lastUsed: 2 },
      { key: 'b', label: 'b', count: 1, lastUsed: 2 },
      { key: 'd', label: 'd', count: 2, lastUsed: 0 },
    ];
    expect(rankHistory(entries).map((entry) => entry.key)).toEqual([
      'd',
      'b',
      'c',
      'a',
    ]);
    expect(entries.map((entry) => entry.key)).toEqual(['a', 'c', 'b', 'd']);
  });
});

describe('quickAddItems', () => {
  it('offers six ranked capitalised labels excluding filled identities', () => {
    const entries = [
      { key: 'sseta', label: 'ßeta', count: 20, lastUsed: 0 },
      { ...pizza, count: 19 },
      ...Array.from({ length: 8 }, (_, i) => ({
        key: `item${i}`,
        label: `item${i}`,
        count: i + 1,
        lastUsed: 0,
      })),
    ];
    expect(quickAddItems(entries, [' PIZZA ', 'SSeta', ' '])).toEqual([
      { key: 'item7', label: 'Item7' },
      { key: 'item6', label: 'Item6' },
      { key: 'item5', label: 'Item5' },
      { key: 'item4', label: 'Item4' },
      { key: 'item3', label: 'Item3' },
      { key: 'item2', label: 'Item2' },
    ]);
    expect(quickAddItems([pizza], [], 0)).toEqual([]);
    expect(quickAddItems(entries, [], 1)).toEqual([
      { key: 'sseta', label: 'SSeta' },
    ]);
  });
});

describe('removeEntry', () => {
  it('removes only the matching key', () => {
    const sushi = { key: 'sushi', label: 'Sushi', count: 2, lastUsed: 3 };
    expect(removeEntry([pizza, sushi], 'pizza')).toEqual([sushi]);
  });
});

describe('history storage', () => {
  it('writes the versioned raw storage format and loads it back', () => {
    const { data, storage } = memoryStorage();
    expect(saveHistory([pizza], storage)).toBe(true);
    expect(data.get('optionHistory')).toBe(
      JSON.stringify({ version: 1, entries: [pizza] }),
    );
    expect(loadHistory(storage)).toEqual([pizza]);
  });
  it('starts empty when the key is missing', () => {
    expect(loadHistory(memoryStorage().storage)).toEqual([]);
  });
  it.each([
    '{nope',
    'null',
    '5',
    '{}',
    '{"version":2,"entries":[]}',
    '{"version":1,"entries":"x"}',
  ])('starts empty for foreign or corrupt data %s', (raw) => {
    const { data, storage } = memoryStorage();
    data.set(HISTORY_KEY, raw);
    expect(loadHistory(storage)).toEqual([]);
  });
  it.each([
    null,
    5,
    {},
    { ...pizza, label: 5 },
    { ...pizza, label: '' },
    { ...pizza, label: ' Pizza ' },
    { ...pizza, key: 'foreign' },
    { ...pizza, count: 0 },
    { ...pizza, count: 1.5 },
    { ...pizza, count: -1 },
    { ...pizza, count: 2 ** 53 },
    { ...pizza, count: '1' },
    { ...pizza, lastUsed: NaN },
    { ...pizza, lastUsed: 'x' },
    { ...pizza, lastUsed: Infinity },
    { ...pizza, count: 7 },
  ])(
    'drops an invalid or later duplicate entry while keeping valid entries: %j',
    (bad) => {
      const { data, storage } = memoryStorage();
      data.set(
        HISTORY_KEY,
        JSON.stringify({ version: 1, entries: [pizza, bad] }),
      );
      expect(loadHistory(storage)).toEqual([pizza]);
    },
  );
  it('ranks and caps valid stored entries', () => {
    const { data, storage } = memoryStorage();
    const entries = Array.from({ length: 201 }, (_, i) => ({
      key: `item${i}`,
      label: `item${i}`,
      count: i + 1,
      lastUsed: 0,
    }));
    data.set(HISTORY_KEY, JSON.stringify({ version: 1, entries }));
    const loaded = loadHistory(storage);
    expect(loaded).toHaveLength(200);
    expect(loaded[0]).toEqual(entries[200]);
    expect(loaded.map((entry) => entry.key)).not.toContain('item0');
  });
  it('handles throwing storage methods', () => {
    expect(loadHistory(throwingStorage)).toEqual([]);
    expect(saveHistory([], throwingStorage)).toBe(false);
  });
  it('handles a throwing localStorage getter', () => {
    const getter = vi
      .spyOn(window, 'localStorage', 'get')
      .mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
      });
    try {
      expect(loadHistory()).toEqual([]);
      expect(saveHistory([])).toBe(false);
    } finally {
      getter.mockRestore();
    }
  });
});
