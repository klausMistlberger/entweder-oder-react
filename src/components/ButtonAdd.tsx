import classes from './ButtonAdd.module.css';

interface ButtonAddProps {
  onClick: () => void;
}

const AddOptionButton = (props: ButtonAddProps) => {
  return (
    <button
      type="button"
      title="add option"
      aria-label="Add option"
      className={classes['button-add']}
      onClick={props.onClick}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
      Add option
    </button>
  );
};

export default AddOptionButton;
