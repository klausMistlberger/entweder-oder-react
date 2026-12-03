import classes from './ButtonRemove.module.css';

interface ButtonRemoveProps {
  index: number;
  onRemove: () => void;
}

const ButtonRemove = (props: ButtonRemoveProps) => {
  return (
    <button
      type="button"
      title="remove option"
      aria-label={`Remove option ${props.index + 1}`}
      onClick={props.onRemove}
      className={`${classes['remove-button']} shadow`}
    >
      -
    </button>
  );
};

export default ButtonRemove;
