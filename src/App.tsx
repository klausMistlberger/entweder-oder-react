import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './App.css';
import '@theme-toggles/react/styles/expand.css';
import { Expand } from '@theme-toggles/react';
import AddOptionButton from './components/ButtonAdd';
import Input from './components/Input';
import { EMPTY_OUTPUT, pickResult } from './lib/decision';
import { shareLink, type ShareOutcome } from './lib/share';
import { buildShareUrl, parseShareParams } from './lib/shareUrl';

type Option = { id: string; value: string; placeholder: string };

const createOption = (value = ''): Option => ({
  id: crypto.randomUUID(),
  value,
  placeholder: '•••',
});

const SHARE_STATUS: Record<ShareOutcome, string> = {
  shared: '',
  cancelled: '',
  copied: 'Link copied',
  failed: 'Could not share this link',
};

const countFilled = (values: readonly string[]) =>
  values.filter((value) => value.trim() !== '').length;

const App = () => {
  const [options, setOptions] = useState<Option[]>(() => {
    const values = parseShareParams(window.location.search);
    return values ? values.map(createOption) : [createOption(), createOption()];
  });
  const [output, setOutput] = useState(EMPTY_OUTPUT);
  const [shareStatus, setShareStatus] = useState('');
  const [darkMode, setDarkMode] = useState(() =>
    document.body.classList.contains('dark-mode'),
  );

  const inputRefs = useRef(new Map<string, HTMLInputElement>());
  const focusId = useRef<string | null>(null);

  useLayoutEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
    document.body.classList.toggle('dark-mode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (focusId.current === null) return;
    inputRefs.current.get(focusId.current)?.focus();
    focusId.current = null;
  }, [options]);

  const setInputRef = (id: string, element: HTMLInputElement | null) => {
    if (element) inputRefs.current.set(id, element);
    else inputRefs.current.delete(id);
  };

  const optionChangeHandler = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = event.target;
    setOptions((prev) =>
      prev.map((option) => (option.id === id ? { ...option, value } : option)),
    );
  };

  const addOption = () => {
    const option = createOption();
    focusId.current = option.id;
    setOptions((prev) => [...prev, option]);
  };

  const removeOption = (id: string) => {
    const index = options.findIndex((option) => option.id === id);
    const remaining = options.filter((option) => option.id !== id);
    focusId.current =
      remaining[Math.min(index, remaining.length - 1)]?.id ?? null;
    setOptions((prev) => prev.filter((option) => option.id !== id));
  };

  const clickGoHandler = () => {
    const values = options.map((option) => option.value);
    setOutput(pickResult(values));
    if (countFilled(values) >= 2) {
      window.history.replaceState(null, '', buildShareUrl(values));
    }
  };

  const clickResetHandler = () => {
    setOptions([createOption(), createOption()]);
    setOutput(EMPTY_OUTPUT);
    setShareStatus('');
    window.history.replaceState(null, '', window.location.pathname);
  };

  const clickShareHandler = async () => {
    const values = options.map((option) => option.value);
    const url =
      countFilled(values) >= 2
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
      placeholder={option.placeholder}
      value={option.value}
      onChange={optionChangeHandler}
      removeOption={removeOption}
      options={options.length}
    />
  ));

  return (
    <div className="App">
      <header>
        <Expand
          duration={750}
          className="theme-toggle"
          toggled={darkMode}
          onClick={() => setDarkMode((d) => !d)}
          aria-label="Toggle dark mode"
          title="Toggle dark mode"
        />
      </header>
      <h1>Decide for Me</h1>

      <form className="form">
        {inputs}
        <AddOptionButton onClick={addOption} />
        <button
          type="button"
          className="result-button shadow"
          onClick={clickGoHandler}
        >
          GO
        </button>
      </form>
      <div className="output" aria-live="polite">
        {output}
      </div>

      <div className="utility-button-container">
        <button
          type="button"
          className="utility-button reset-button shadow"
          onClick={clickResetHandler}
        >
          Reset
        </button>
        <button
          type="button"
          className="utility-button share-button shadow"
          onClick={clickShareHandler}
        >
          Share
        </button>
      </div>
      <p className="share-status" role="status">
        {shareStatus}
      </p>
    </div>
  );
};

export default App;
