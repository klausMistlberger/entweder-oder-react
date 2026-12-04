import type React from 'react';
import type { QuickAddItem } from '../lib/history';
import classes from './QuickAdd.module.css';

interface QuickAddProps {
  items: readonly QuickAddItem[];
  onAdd: (label: string, index: number) => void;
  ref: React.Ref<HTMLUListElement>;
}

const QuickAdd = ({ items, onAdd, ref }: QuickAddProps) => {
  if (items.length === 0) return null;
  return (
    <section className={classes.wrap} aria-labelledby="quick-add-title">
      <p id="quick-add-title" className={classes.title}>
        Used before
      </p>
      <ul className={classes.chips} ref={ref}>
        {items.map(({ key, label }, index) => (
          <li key={key}>
            <button
              type="button"
              className={classes.chip}
              aria-label={`Add ${label}`}
              onClick={() => onAdd(label, index)}
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              {label}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default QuickAdd;
