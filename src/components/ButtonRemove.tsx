import classes from './ButtonRemove.module.css';

interface ButtonRemoveProps {
  onRemove: () => void;
}

const ButtonRemove = (props: ButtonRemoveProps) => {
  return (
    <button
      type="button"
      title="remove option"
      onClick={props.onRemove}
      className={`${classes['remove-button']} shadow`}
    >
      -
    </button>
  );
};

export default ButtonRemove;
