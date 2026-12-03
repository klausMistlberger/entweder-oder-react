import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const option = (n: number) => screen.getByLabelText(`Option ${n}`);
const button = (name: string) => screen.getByRole('button', { name });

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

  it('shows the picked option on GO and writes the share query', async () => {
    const user = userEvent.setup();
    render(<App />);
    await fillTwo(user);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('GO'));
    expect(screen.getByText('A')).toHaveClass('output');
    expect(window.location.search).toBe('?0=A&1=B');
  });

  it('resets inputs, output and the URL query', async () => {
    window.history.replaceState(null, '', '/?0=Tea&1=Coffee');
    const user = userEvent.setup();
    render(<App />);
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.5).mockReturnValueOnce(0);
    await user.click(button('GO'));
    expect(screen.getByText('Tea')).toHaveClass('output');
    await user.click(button('Reset'));
    expect(option(1)).toHaveValue('');
    expect(option(2)).toHaveValue('');
    expect(screen.getByText('•••')).toHaveClass('output');
    expect(window.location.search).toBe('');
  });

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

  it('persists the theme and flips the body class when toggled', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(localStorage.getItem('darkMode')).toBe('false');
    expect(document.body).not.toHaveClass('dark-mode');
    await user.click(button('Toggle dark mode'));
    expect(localStorage.getItem('darkMode')).toBe('true');
    expect(document.body).toHaveClass('dark-mode');
  });
});
