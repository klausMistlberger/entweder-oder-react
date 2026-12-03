import { describe, expect, it } from 'vitest';
import {
  EMPTY_OUTPUT,
  IDK_PROBABILITY,
  IDK_TEXT,
  filledValues,
  pickResult,
} from './decision';

const draws = (...values: number[]) => {
  const queue = [...values];
  return () => {
    const next = queue.shift();
    if (next === undefined) throw new Error('random() called too often');
    return next;
  };
};

const options = (n: number) => Array.from({ length: n }, (_, i) => `opt${i}`);

const buckets = [2, 3, 10].flatMap((n) =>
  Array.from({ length: n }, (_, i) => ({ n, i })),
);

describe('filledValues', () => {
  it('drops whitespace-only values, trims values, and keeps their order', () => {
    expect(filledValues(['  A ', ' \t ', 'B\n', '', ' C'])).toEqual([
      'A',
      'B',
      'C',
    ]);
  });
});

describe('pickResult', () => {
  it('returns the empty output when no value is filled', () => {
    expect(pickResult(['', ''], draws())).toBe(EMPTY_OUTPUT);
  });

  it('treats whitespace-only values as empty', () => {
    expect(pickResult(['  ', '\t', ' \n '], draws())).toBe(EMPTY_OUTPUT);
  });

  it('returns the IDK text when the first draw is below the IDK probability', () => {
    expect(pickResult(['A', 'B'], draws(0.0499, 0))).toBe(IDK_TEXT);
  });

  it('picks an option when the first draw equals the IDK probability', () => {
    expect(pickResult(['A', 'B'], draws(0.05, 0))).toBe('A');
  });

  it.each(buckets)(
    'maps both ends of bucket $i of $n to option $i',
    ({ n, i }) => {
      const values = options(n);
      expect(pickResult(values, draws(0.5, i / n))).toBe(`opt${i}`);
      expect(pickResult(values, draws(0.5, (i + 1) / n - 1e-9))).toBe(
        `opt${i}`,
      );
    },
  );

  it('never returns empty entries between filled ones', () => {
    const values = ['', 'A', ' ', 'B', ''];
    expect(pickResult(values, draws(0.5, 0))).toBe('A');
    expect(pickResult(values, draws(0.5, 0.999999))).toBe('B');
  });

  it('uses an IDK probability of 0.05', () => {
    expect(IDK_PROBABILITY).toBe(0.05);
  });
});
