import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './App.css';
import '@theme-toggles/react/styles/expand.css';
import { Expand } from '@theme-toggles/react';
import AddOptionButton from './components/ButtonAdd';
import Input from './components/Input';
import QuickAdd from './components/QuickAdd';
import Result from './components/Result';
import {
  EMPTY_OUTPUT,
  IDK_TEXT,
  filledValues,
  pickResult,
} from './lib/decision';
import { shareLink, type ShareOutcome } from './lib/share';
import { buildShareUrl, parseShareParams } from './lib/shareUrl';
import {
  loadHistory,
  quickAddItems,
  recordUsage,
  saveHistory,
  type HistoryEntry,
} from './lib/history';

type Option = { id: string; value: string };
type View = 'options' | 'result';

const createOption = (value = ''): Option => ({
  id: crypto.randomUUID(),
  value,
});

const SHARE_STATUS: Record<ShareOutcome, string> = {
  shared: '',
  cancelled: '',
  copied: 'Link copied',
  failed: 'Could not share this link',
};

const App = () => {
  const [options, setOptions] = useState<Option[]>(() => {
    const values = parseShareParams(window.location.search);
    return values ? values.map(createOption) : [createOption(), createOption()];
  });
  const [output, setOutput] = useState(EMPTY_OUTPUT);
  const [view, setView] = useState<View>('options');
  const [roll, setRoll] = useState(0);
  const [shareStatus, setShareStatus] = useState('');
  const [darkMode, setDarkMode] = useState(() =>
    document.body.classList.contains('dark-mode'),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  const inputRefs = useRef(new Map<string, HTMLInputElement>());
  const focusId = useRef<string | null>(null);
  const goButtonRef = useRef<HTMLButtonElement>(null);
  const quickAddRef = useRef<HTMLUListElement>(null);
  const focusChip = useRef<number | null>(null);
  const rollRef = useRef(roll);
  const prevViewRef = useRef<View>(view);

  useEffect(() => {
    rollRef.current = roll;
  }, [roll]);

  useEffect(() => {
    if (window.history.state?.view === 'result') {
      window.history.replaceState(null, '', window.location.href);
    }
  }, []);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      if (event.state?.view === 'result' && rollRef.current > 0) {
        setView('result');
      } else if (event.state?.view === 'result') {
        setView('options');
        window.history.replaceState(null, '', window.location.href);
      } else {
        setView('options');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (prevViewRef.current === 'result' && view === 'options') {
      goButtonRef.current?.focus();
    }
    prevViewRef.current = view;
  }, [view]);

  useLayoutEffect(() => {
    try {
      localStorage.setItem('darkMode', JSON.stringify(darkMode));
    } catch {
      // Storage unavailable: the theme still applies for this session.
    }
    document.body.classList.toggle('dark-mode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (focusId.current === null) return;
    inputRefs.current.get(focusId.current)?.focus();
    focusId.current = null;
  }, [options]);

  useEffect(() => {
    if (focusChip.current === null) return;
    const chips = quickAddRef.current?.querySelectorAll('button');
    if (chips?.length)
      chips[Math.min(focusChip.current, chips.length - 1)]?.focus();
    else goButtonRef.current?.focus();
    focusChip.current = null;
  }, [options]);

  const setInputRef = (id: string, element: HTMLInputElement | null) => {
    if (element) inputRefs.current.set(id, element);
    else inputRefs.current.delete(id);
  };

  const optionChangeHandler = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = event.target;
    setRoll(0);
    setOptions((prev) =>
      prev.map((option) => (option.id === id ? { ...option, value } : option)),
    );
  };

  const addOption = () => {
    const option = createOption();
    focusId.current = option.id;
    setRoll(0);
    setOptions((prev) => [...prev, option]);
  };

  const addLabel = (label: string) => {
    const empty = options.find((option) => option.value.trim() === '');
    setRoll(0);
    setOptions((prev) =>
      empty
        ? prev.map((option) =>
            option.id === empty.id ? { ...option, value: label } : option,
          )
        : [...prev, createOption(label)],
    );
  };

  const quickAddHandler = (label: string, index: number) => {
    focusChip.current = index;
    addLabel(label);
  };

  const removeOption = (id: string) => {
    const index = options.findIndex((option) => option.id === id);
    const remaining = options.filter((option) => option.id !== id);
    focusId.current =
      remaining[Math.min(index, remaining.length - 1)]?.id ?? null;
    setRoll(0);
    setOptions((prev) => prev.filter((option) => option.id !== id));
  };

  const updateHistory = (next: HistoryEntry[]) => {
    setHistory(next);
    saveHistory(next);
  };

  const clickGoHandler = () => {
    const values = options.map((option) => option.value);
    if (filledValues(values).length === 0) return;
    updateHistory(recordUsage(history, values));
    setOutput(pickResult(values));
    setRoll((r) => r + 1);
    setView('result');
    window.history.pushState(
      { view: 'result' },
      '',
      filledValues(values).length >= 2
        ? buildShareUrl(values)
        : window.location.href,
    );
  };

  const clickAgainHandler = () => {
    setOutput(pickResult(options.map((option) => option.value)));
    setRoll((r) => r + 1);
  };

  const clickBackHandler = () => {
    window.history.back();
  };

  const clickResetHandler = () => {
    setOptions([createOption(), createOption()]);
    setOutput(EMPTY_OUTPUT);
    setRoll(0);
    setShareStatus('');
    window.history.replaceState(null, '', window.location.pathname);
  };

  const clickShareHandler = async () => {
    const values = options.map((option) => option.value);
    const url =
      filledValues(values).length >= 2
        ? buildShareUrl(values)
        : window.location.origin + '/';
    setShareStatus(SHARE_STATUS[await shareLink(url)]);
  };

  const inputs = options.map((option, index) => (
    <Input
      key={option.id}
      id={option.id}
      index={index}
      ref={(element) => setInputRef(option.id, element)}
      value={option.value}
      onChange={optionChangeHandler}
      removeOption={removeOption}
      options={options.length}
    />
  ));

  return (
    <div className="App">
      <header>
        <div className="brand">
          <span className="logo" aria-hidden="true">
            ?
          </span>
          Decide for me
        </div>
        <Expand
          duration={750}
          className="theme-toggle"
          toggled={darkMode}
          onClick={() => setDarkMode((d) => !d)}
          aria-label="Toggle dark mode"
          title="Toggle dark mode"
        />
      </header>

      {view === 'options' ? (
        <>
          <h1>Can't decide?</h1>
          <p className="subtitle">Add your options. We'll pick one.</p>
          <form className="form list">
            {inputs}
            <AddOptionButton onClick={addOption} />
          </form>
          <QuickAdd
            ref={quickAddRef}
            items={quickAddItems(
              history,
              options.map((option) => option.value),
            )}
            onAdd={quickAddHandler}
          />
        </>
      ) : (
        <Result
          key={roll}
          text={output}
          options={filledValues(options.map((o) => o.value))}
          idk={output === IDK_TEXT}
        />
      )}

      <div className="actions">
        {view === 'options' ? (
          <button
            type="button"
            className="primary"
            ref={goButtonRef}
            onClick={clickGoHandler}
          >
            Decide
          </button>
        ) : (
          <button type="button" className="primary" onClick={clickAgainHandler}>
            Again
          </button>
        )}
        <div className="secondary">
          {view === 'options' ? (
            <button type="button" className="ghost" onClick={clickResetHandler}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              Clear
            </button>
          ) : (
            <button type="button" className="ghost" onClick={clickBackHandler}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
              Edit options
            </button>
          )}
          <button type="button" className="ghost" onClick={clickShareHandler}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3v13M7 8l5-5 5 5" />
              <path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
            </svg>
            Share
          </button>
        </div>
        <p className="share-status" role="status">
          {shareStatus}
        </p>
        <footer className="version">v{__APP_VERSION__}</footer>
      </div>
    </div>
  );
};

export default App;
