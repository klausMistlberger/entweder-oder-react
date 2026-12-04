import classes from './ButtonRemove.module.css';

interface ButtonRemoveProps {
  label: string;
  title?: string;
  onRemove: () => void;
}

const ButtonRemove = (props: ButtonRemoveProps) => {
  return (
    <button
      type="button"
      title={props.title ?? 'remove option'}
      aria-label={props.label}
      onClick={props.onRemove}
      className={classes['remove-button']}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
};

export default ButtonRemove;
