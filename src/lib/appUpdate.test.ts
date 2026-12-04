import { describe, expect, it, vi } from 'vitest';
import { parseShareParams } from './shareUrl';
import { appScript, applyUpdate } from './appUpdate';

describe('app update', () => {
  it('finds the built app script', () => {
    expect(
      appScript(
        '<script type="module" crossorigin src="/assets/index-D9hegfoo.js"></script>',
      ),
    ).toBe('/assets/index-D9hegfoo.js');
  });

  it('returns null for the development entry and empty HTML', () => {
    expect(
      appScript('<script type="module" src="/src/main.tsx"></script>'),
    ).toBe(null);
    expect(appScript('')).toBeNull();
  });

  it.each([
    ['A', ''],
    ['Fish & Chips', '', '50% off #1'],
  ])('round-trips options through the update URL', (...values: string[]) => {
    const reload = vi.fn();

    applyUpdate(values, reload);

    expect(parseShareParams(window.location.search)).toEqual(values);
    expect(reload).toHaveBeenCalledOnce();
  });
});
