import { useEffect, useRef, type Ref } from 'react';
import { displayLabel, type HistoryEntry } from '../lib/history';
import ButtonRemove from './ButtonRemove';
import classes from './OptionHistory.module.css';

interface OptionHistoryProps {
  entries: readonly HistoryEntry[];
  onAdd: (label: string) => void;
  onRemove: (key: string, index: number) => void;
  listRef: Ref<HTMLUListElement>;
}

const OptionHistory = ({
  entries,
  onAdd,
  onRemove,
  listRef,
}: OptionHistoryProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <>
      <h1 className={classes.heading} tabIndex={-1} ref={headingRef}>
        History
      </h1>
      {entries.length > 0 ? (
        <>
          <p className="subtitle">Most used first. Tap one to add it.</p>
          <ul className={classes.list} ref={listRef} aria-label="Saved options">
            {entries.map((entry, index) => (
              <li className={classes.row} key={entry.key}>
                <button
                  type="button"
                  className={classes.pick}
                  aria-label={`Add ${displayLabel(entry.label)}`}
                  onClick={() => onAdd(displayLabel(entry.label))}
                >
                  {displayLabel(entry.label)}
                </button>
                <ButtonRemove
                  label={`Remove ${displayLabel(entry.label)} from history`}
                  title="remove from history"
                  onRemove={() => onRemove(entry.key, index)}
                />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="subtitle">
          No options yet. Options you decide on show up here.
        </p>
      )}
    </>
  );
};

export default OptionHistory;
