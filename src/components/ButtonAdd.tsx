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
      className={`${classes['button-add']} shadow`}
      onClick={props.onClick}
    >
      +
    </button>
  );
};

export default AddOptionButton;
