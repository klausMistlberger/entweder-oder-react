import React from 'react';
import classes from './ButtonRemove.module.css';

const ButtonRemove = (props) => {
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
