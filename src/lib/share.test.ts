import { describe, expect, it, vi } from 'vitest';
import { shareLink } from './share';

const URL_TO_SHARE = 'https://decideforme.net/?0=A&1=B';

const clipboard = (result: Promise<void>) => ({
  writeText: vi.fn<(text: string) => Promise<void>>(() => result),
});

describe('shareLink', () => {
  it('reports shared when the share sheet resolves', async () => {
    const share = vi.fn(() => Promise.resolve());
    expect(await shareLink(URL_TO_SHARE, { share })).toBe('shared');
    expect(share).toHaveBeenCalledWith({
      title: 'Decide for Me',
      url: URL_TO_SHARE,
    });
  });

  it('reports cancelled without touching the clipboard when the user aborts', async () => {
    const board = clipboard(Promise.resolve());
    const share = () => Promise.reject(new DOMException('x', 'AbortError'));
    expect(await shareLink(URL_TO_SHARE, { share, clipboard: board })).toBe(
      'cancelled',
    );
    expect(board.writeText).not.toHaveBeenCalled();
  });

  it('falls back to the clipboard when sharing fails otherwise', async () => {
    const board = clipboard(Promise.resolve());
    const share = () => Promise.reject(new Error('not allowed'));
    expect(await shareLink(URL_TO_SHARE, { share, clipboard: board })).toBe(
      'copied',
    );
    expect(board.writeText).toHaveBeenCalledWith(URL_TO_SHARE);
  });

  it('uses the clipboard when share is unavailable', async () => {
    const board = clipboard(Promise.resolve());
    expect(await shareLink(URL_TO_SHARE, { clipboard: board })).toBe('copied');
    expect(board.writeText).toHaveBeenCalledWith(URL_TO_SHARE);
  });

  it('reports failed when the clipboard rejects', async () => {
    const board = clipboard(Promise.reject(new Error('denied')));
    expect(await shareLink(URL_TO_SHARE, { clipboard: board })).toBe('failed');
  });

  it('reports failed when neither share nor clipboard exists', async () => {
    expect(await shareLink(URL_TO_SHARE, {})).toBe('failed');
  });
});
