import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import App from './App';
import { IDK_TEXT } from './lib/decision';
import { historyKey, type HistoryEntry } from './lib/history';

const option = (n: number) => screen.getByLabelText(`Option ${n}`);
const button = (name: string) => screen.getByRole('button', { name });
const heading = () => screen.getByRole('heading', { level: 2 });
const storedHistory = (): { version: number; entries: HistoryEntry[] } =>
  JSON.parse(localStorage.getItem('optionHistory') ?? 'null');
const seed = (...entries: [label: string, count: number][]) =>
  localStorage.setItem(
    'optionHistory',
    JSON.stringify({
      version: 1,
      entries: entries.map(([label, count]) => ({
        key: historyKey(label),
        label,
        count,
        lastUsed: 0,
      })),
    }),
  );
const chips = () =>
  within(screen.getByRole('region', { name: 'Used before' })).getAllByRole(
    'button',
  );
const values = () =>
  screen
    .getAllByRole('textbox')
    .map((input) => (input as HTMLInputElement).value);

const fillTwo = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(option(1), 'A');
  await user.type(option(2), 'B');
};

describe('App', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('pre-fills the options from a shared link', () => {
    window.history.replaceState(null, '', '/?0=Tea&1=Coffee');
    render(<App />);
    expect(option(1)).toHaveValue('Tea');
    expect(option(2)).toHaveValue('Coffee');
  });

  it('adds and removes the clicked option and moves focus', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    await user.click(button('Add option'));
    expect(option(3)).toHaveFocus();
    await user.type(option(3), 'C');
    await user.click(button('Remove option 2'));
    expect(
      screen
        .getAllByRole('textbox')
        .map((input) => (input as HTMLInputElement).value),
    ).toEqual(['A', 'C']);
    expect(option(2)).toHaveFocus();
  });

  it('shows the result on its own screen on GO', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    const length = window.history.length;
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent('A');
    expect(heading()).toHaveFocus();
    expect(screen.queryByLabelText('Option 1')).toBeNull();
    expect(window.location.search).toBe('?0=A&1=B');
    expect(window.history.state).toEqual({ view: 'result' });
    expect(window.history.length).toBe(length + 1);
  });

  it('marks the winner among the options on the result screen', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    const items = within(
      screen.getByRole('list', { name: 'Options' }),
    ).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['A', 'B']);
    expect(items[0]).toHaveAttribute('aria-current', 'true');
    expect(items[1]).not.toHaveAttribute('aria-current');
    expect(items[1]?.querySelector('s')).toHaveTextContent('B');
  });

  it('marks no option on the IDK result', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.01);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent(IDK_TEXT);
    const list = screen.getByRole('list', { name: 'Options' });
    const items = within(list).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['A', 'B']);
    items.forEach((item) => expect(item).not.toHaveAttribute('aria-current'));
    expect(list.querySelector('s')).toBeNull();
  });

  it('returns to the unchanged options on Back', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    await user.click(button('Edit options'));
    expect(await screen.findByLabelText('Option 1')).toHaveValue('A');
    expect(option(2)).toHaveValue('B');
    expect(button('Decide')).toHaveFocus();
  });

  it('re-rolls and remounts the result on Again', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.9)
      .mockReturnValueOnce(0.01)
      .mockReturnValueOnce(0.02);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent('A');
    const length = window.history.length;
    const first = heading();

    await user.click(button('Again'));
    expect(heading()).toHaveTextContent('A');
    expect(heading()).not.toBe(first);
    expect(heading()).toHaveFocus();

    await user.click(button('Again'));
    expect(heading()).toHaveTextContent('B');
    expect(heading()).toHaveFocus();

    await user.click(button('Again'));
    expect(heading()).toHaveTextContent(IDK_TEXT);
    const idk = heading();
    expect(idk).toHaveFocus();

    await user.click(button('Again'));
    expect(heading()).toHaveTextContent(IDK_TEXT);
    expect(heading()).not.toBe(idk);
    expect(heading()).toHaveFocus();
    expect(window.history.length).toBe(length);
  });

  it('stays on the options for empty and whitespace-only inputs', async () => {
    const user = userEvent.setup();
    render(<App />);
    const length = window.history.length;
    await user.click(button('Decide'));
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    await user.type(option(1), '   ');
    await user.type(option(2), '   ');
    await user.click(button('Decide'));
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(window.history.state).toBeNull();
    expect(window.history.length).toBe(length);
  });

  it('shows a single filled option without writing the share query', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(option(1), 'A');
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent('A');
    expect(window.location.search).toBe('');
    await user.click(button('Edit options'));
    expect(await screen.findByLabelText('Option 1')).toHaveValue('A');
  });

  it('treats a picked "•••" option as a real result', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(option(1), '•••');
    await user.type(option(2), 'B');
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent('•••');
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { view: 'result' } }),
      );
    });
    expect(heading()).toHaveTextContent('•••');
  });

  it.each([
    [
      'an edit',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.type(option(1), 'C');
      },
      ['AC', 'B'],
    ],
    [
      'Add option',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(button('Add option'));
      },
      ['A', 'B', ''],
    ],
    [
      'Clear',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(button('Clear'));
      },
      ['', ''],
    ],
  ])('discards the result on Forward after %s', async (_, change, expected) => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    await change(user);
    window.history.replaceState({ view: 'result' }, '');
    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { view: 'result' } }),
      );
    });
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(values()).toEqual(expected);
    expect(window.history.state).toBeNull();
  });

  it('shows the options from the query when reloaded on the result entry', () => {
    window.history.replaceState({ view: 'result' }, '', '/?0=Tea&1=Coffee');
    render(<App />);
    expect(option(1)).toHaveValue('Tea');
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(window.history.state).toBeNull();
  });

  it('resets inputs and the URL query', async () => {
    window.history.replaceState(null, '', '/?0=Tea&1=Coffee');
    const user = userEvent.setup();
    render(<App />);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent('Tea');
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    await user.click(button('Clear'));
    expect(option(1)).toHaveValue('');
    expect(option(2)).toHaveValue('');
    expect(window.location.search).toBe('');
  });

  it.each([
    ['copies the link', () => Promise.resolve(), 'Link copied'],
    [
      'reports a failed copy',
      () => Promise.reject(new Error('denied')),
      'Could not share this link',
    ],
  ])(
    '%s from the result screen when share is unavailable',
    async (_, copy, status) => {
      const user = userEvent.setup();
      const writeText = vi.fn<(text: string) => Promise<void>>(copy);
      Object.defineProperty(navigator, 'share', {
        value: undefined,
        configurable: true,
      });
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        configurable: true,
      });
      render(<App />);
      await fillTwo(user);
      vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
      await user.click(button('Decide'));
      await user.click(button('Share'));
      expect(await screen.findByRole('status')).toHaveTextContent(status);
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/?0=A&1=B`,
      );
    },
  );

  it('copies the link and shows a status when share is unavailable', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    );
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(<App />);
    await fillTwo(user);
    await user.click(button('Share'));
    expect(await screen.findByRole('status')).toHaveTextContent('Link copied');
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/?0=A&1=B`,
    );
  });

  it('shows the app version in the footer', () => {
    render(<App />);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      `v${__APP_VERSION__}`,
    );
    expect(__APP_VERSION__).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('persists the theme and flips the body class when toggled', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(localStorage.getItem('darkMode')).toBe('false');
    expect(document.body).not.toHaveClass('dark-mode');
    await user.click(button('Toggle dark mode'));
    expect(localStorage.getItem('darkMode')).toBe('true');
    expect(document.body).toHaveClass('dark-mode');
  });

  it('records each distinct option once per Decide', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(option(1), 'Pizza');
    await user.type(option(2), 'pizza ');
    await user.click(button('Add option'));
    await user.type(option(3), 'Sushi');
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(
      storedHistory().entries.map(({ key, count }) => ({ key, count })),
    ).toEqual([
      { key: 'pizza', count: 1 },
      { key: 'sushi', count: 1 },
    ]);
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    await user.click(button('Decide'));
    expect(
      storedHistory().entries.map(({ key, count }) => ({ key, count })),
    ).toEqual([
      { key: 'pizza', count: 2 },
      { key: 'sushi', count: 2 },
    ]);
  });

  it('counts differently capitalised spellings as one option', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(option(1), 'ßeta');
    await user.type(option(2), 'SSETA');
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(storedHistory().entries).toEqual([
      { key: 'sseta', label: 'SSETA', count: 1, lastUsed: expect.any(Number) },
    ]);
  });

  it('does not record while editing', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    await user.click(button('Add option'));
    await user.click(button('Remove option 3'));
    expect(localStorage.getItem('optionHistory')).toBeNull();
  });

  it('does not record on Again, Clear or a shared link', async () => {
    window.history.replaceState(null, '', '/?0=Tea&1=Coffee');
    const user = userEvent.setup();
    render(<App />);
    expect(localStorage.getItem('optionHistory')).toBeNull();
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0);
    await user.click(button('Decide'));
    const recorded = storedHistory();
    await user.click(button('Again'));
    expect(storedHistory()).toEqual(recorded);
    expect(recorded.entries.map(({ key, count }) => ({ key, count }))).toEqual([
      { key: 'coffee', count: 1 },
      { key: 'tea', count: 1 },
    ]);
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    await user.click(button('Clear'));
    expect(storedHistory()).toEqual(recorded);
  });

  it('counts an IDK result', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.01);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent(IDK_TEXT);
    expect(
      storedHistory().entries.map(({ key, count }) => ({ key, count })),
    ).toEqual([
      { key: 'a', count: 1 },
      { key: 'b', count: 1 },
    ]);
  });

  it('keeps working when stored history is corrupt', async () => {
    localStorage.setItem('optionHistory', '{nope');
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent('A');
    expect(storedHistory().entries).toHaveLength(2);
  });

  it('keeps working when storage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(heading()).toHaveTextContent('A');
    await user.click(button('Toggle dark mode'));
    expect(document.body).toHaveClass('dark-mode');
  });

  it('writes history once per Decide under StrictMode', async () => {
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const user = userEvent.setup();
    render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
    expect(
      write.mock.calls.filter(([key]) => key === 'optionHistory'),
    ).toHaveLength(0);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    expect(
      write.mock.calls.filter(([key]) => key === 'optionHistory'),
    ).toHaveLength(1);
    expect(storedHistory().entries.map((entry) => entry.count)).toEqual([1, 1]);
  });

  it('shows no quick-add chips without history', () => {
    render(<App />);
    expect(screen.queryByText('Used before')).toBeNull();
  });

  it('shows the six most-used options as uppercased chips', () => {
    seed(
      ['salad', 1],
      ['sushi', 6],
      ['7-eleven', 2],
      ['pizza', 8],
      ['thai', 4],
      ['burger', 7],
      ['ramen', 3],
    );
    render(<App />);
    expect(chips().map((chip) => chip.getAttribute('aria-label'))).toEqual([
      'Add Pizza',
      'Add Burger',
      'Add Sushi',
      'Add Thai',
      'Add Ramen',
      'Add 7-eleven',
    ]);
    expect(chips().map((chip) => chip.textContent)).toEqual([
      'Pizza',
      'Burger',
      'Sushi',
      'Thai',
      'Ramen',
      '7-eleven',
    ]);
  });

  it('fills the first empty row, then appends, and hides used chips', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const user = userEvent.setup();
    render(<App />);
    await user.type(option(1), 'x');
    const snapshot = localStorage.getItem('optionHistory');
    await user.click(button('Add Pizza'));
    expect(values()).toEqual(['x', 'Pizza']);
    expect(screen.queryByRole('button', { name: 'Add Pizza' })).toBeNull();
    expect(button('Add Burger')).toHaveFocus();
    await user.click(button('Add Burger'));
    expect(values()).toEqual(['x', 'Pizza', 'Burger']);
    await user.click(button('Add Sushi'));
    expect(button('Decide')).toHaveFocus();
    expect(localStorage.getItem('optionHistory')).toBe(snapshot);
  });

  it.each([
    ['ßeta', 'SSeta'],
    ['\u0390x', '\u0399\u0308\u0301x'],
  ])(
    'hides the chip of an option whose capital form differs (%#)',
    async (label, display) => {
      seed([label, 1]);
      const user = userEvent.setup();
      render(<App />);
      await user.click(button(`Add ${display}`));
      expect(values()).toEqual([display, '']);
      expect(screen.queryByRole('region', { name: 'Used before' })).toBeNull();
      vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
      await user.click(button('Decide'));
      expect(storedHistory().entries).toMatchObject([
        { key: historyKey(label), count: 2 },
      ]);
    },
  );

  it('hides a chip whose option is already typed, ignoring case', async () => {
    seed(['burger', 1], ['pizza', 2]);
    const user = userEvent.setup();
    render(<App />);
    await user.type(option(1), ' PIZZA ');
    expect(chips().map((chip) => chip.getAttribute('aria-label'))).toEqual([
      'Add Burger',
    ]);
  });

  it('invalidates the result on Forward after a chip insert', async () => {
    seed(['c', 1]);
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    await user.click(button('Add C'));
    window.history.replaceState({ view: 'result' }, '');
    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { view: 'result' } }),
      );
    });
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(values()).toEqual(['A', 'B', 'C']);
    expect(window.history.state).toBeNull();
  });

  it('keeps the history on Clear', async () => {
    seed(['pizza', 1]);
    const snapshot = localStorage.getItem('optionHistory');
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('Clear'));
    expect(button('Add Pizza')).toBeInTheDocument();
    expect(localStorage.getItem('optionHistory')).toBe(snapshot);
  });

  it('opens the history from the header and lists options most used first', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('History'));
    expect(
      screen.getByRole('heading', { level: 1, name: 'History' }),
    ).toHaveFocus();
    expect(
      within(screen.getByRole('list', { name: 'Saved options' }))
        .getAllByRole('button', { name: /^Add / })
        .map((row) => row.getAttribute('aria-label')),
    ).toEqual(['Add Pizza', 'Add Burger', 'Add Sushi']);
    expect(window.history.state).toEqual({ view: 'history' });
  });

  it('adds a history option and returns to the options', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('History'));
    await user.click(button('Add Burger'));
    expect(await screen.findByLabelText('Option 1')).toHaveValue('Burger');
    expect(button('History')).toHaveFocus();
  });

  it('returns without duplicating an option already listed', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const snapshot = localStorage.getItem('optionHistory');
    const user = userEvent.setup();
    render(<App />);
    await user.type(option(1), 'burger');
    await user.click(button('History'));
    await user.click(button('Add Burger'));
    await screen.findByLabelText('Option 1');
    expect(values()).toEqual(['burger', '']);
    expect(localStorage.getItem('optionHistory')).toBe(snapshot);
  });

  it('removes a single option and moves focus to the next row', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('History'));
    await user.click(button('Remove Burger from history'));
    expect(
      within(screen.getByRole('list', { name: 'Saved options' }))
        .getAllByRole('button', { name: /^Add / })
        .map((row) => row.getAttribute('aria-label')),
    ).toEqual(['Add Pizza', 'Add Sushi']);
    expect(button('Add Sushi')).toHaveFocus();
    expect(storedHistory().entries.map((entry) => entry.key)).toEqual([
      'pizza',
      'sushi',
    ]);
  });

  it('clears the history only after confirmation', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('History'));
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    await user.click(button('Clear history'));
    expect(
      within(screen.getByRole('list', { name: 'Saved options' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(3);
    confirm.mockReturnValueOnce(true);
    await user.click(button('Clear history'));
    expect(
      screen.getByText('No options yet. Options you decide on show up here.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear history' })).toBeNull();
    expect(button('Back')).toHaveFocus();
    expect(storedHistory().entries).toEqual([]);
  });

  it('shows the empty state without history', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('History'));
    expect(
      screen.getByText('No options yet. Options you decide on show up here.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear history' })).toBeNull();
  });

  it('follows Back and Forward into the history', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(button('History'));
    act(() =>
      window.dispatchEvent(new PopStateEvent('popstate', { state: null })),
    );
    expect(option(1)).toBeInTheDocument();
    act(() =>
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { view: 'history' } }),
      ),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'History' }),
    ).toBeInTheDocument();
  });

  it('keeps a reachable result when passing through the history', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    await user.click(button('History'));
    await user.click(button('Back'));
    await screen.findByLabelText('Option 1');
    window.history.replaceState({ view: 'result' }, '');
    act(() =>
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { view: 'result' } }),
      ),
    );
    expect(heading()).toHaveTextContent('A');
  });

  it('invalidates the result after adding from the history', async () => {
    seed(['sushi', 1], ['pizza', 3], ['burger', 2]);
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    await user.click(button('History'));
    await user.click(button('Add Pizza'));
    await screen.findByLabelText('Option 1');
    window.history.replaceState({ view: 'result' }, '');
    act(() =>
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { view: 'result' } }),
      ),
    );
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(values()).toEqual(['A', 'B', 'Pizza']);
    expect(window.history.state).toBeNull();
  });

  it('keeps options and result validity when deleting or clearing history', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('Decide'));
    await user.click(button('Edit options'));
    await screen.findByLabelText('Option 1');
    await user.click(button('History'));
    await user.click(button('Remove B from history'));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(button('Clear history'));
    await user.click(button('Back'));
    await screen.findByLabelText('Option 1');
    expect(values()).toEqual(['A', 'B']);
    window.history.replaceState({ view: 'result' }, '');
    act(() =>
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { view: 'result' } }),
      ),
    );
    expect(heading()).toHaveTextContent('A');
  });

  it('opens the history once under StrictMode', async () => {
    window.history.pushState(null, '', '/');
    const user = userEvent.setup();
    render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
    const length = window.history.length;
    await user.click(button('History'));
    expect(window.history.length).toBe(length + 1);
    expect(window.history.state).toEqual({ view: 'history' });
    await user.click(button('Back'));
    await screen.findByLabelText('Option 1');
    expect(button('History')).toHaveFocus();
  });

  it('shows the options when reloaded on the history entry', () => {
    window.history.replaceState({ view: 'history' }, '', '/');
    render(<App />);
    expect(option(1)).toBeInTheDocument();
    expect(window.history.state).toBeNull();
  });
});
