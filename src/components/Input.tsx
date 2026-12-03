import type React from 'react';
import ButtonRemove from './ButtonRemove';
import classes from './Input.module.css';

interface InputProps {
  id: string;
  index: number;
  ref: React.Ref<HTMLInputElement>;
  placeholder: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  removeOption: (id: string) => void;
  options: number;
}

const Input = ({
  id,
  index,
  ref,
  placeholder,
  value,
  onChange,
  removeOption,
  options,
}: InputProps) => {
  return (
    <div className={classes['input-container']}>
      <input
        type="text"
        className={`${classes.input} shadow`}
        placeholder={placeholder}
        id={id}
        aria-label={`Option ${index + 1}`}
        ref={ref}
        onChange={onChange}
        value={value}
      />

      {options > 2 && (
        <ButtonRemove index={index} onRemove={() => removeOption(id)} />
      )}
    </div>
  );
};

export default Input;
