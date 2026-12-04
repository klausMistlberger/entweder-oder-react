import type React from 'react';
import ButtonRemove from './ButtonRemove';
import classes from './Input.module.css';

interface InputProps {
  id: string;
  index: number;
  ref: React.Ref<HTMLInputElement>;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  removeOption: (id: string) => void;
  options: number;
}

const Input = ({
  id,
  index,
  ref,
  value,
  onChange,
  removeOption,
  options,
}: InputProps) => {
  return (
    <div className={classes.row}>
      <span className={classes.num} aria-hidden="true">
        {index + 1}
      </span>
      <input
        type="text"
        className={classes.input}
        placeholder={`Option ${index + 1}`}
        id={id}
        aria-label={`Option ${index + 1}`}
        ref={ref}
        onChange={onChange}
        value={value}
      />

      {options > 2 && (
        <ButtonRemove
          label={`Remove option ${index + 1}`}
          onRemove={() => removeOption(id)}
        />
      )}
    </div>
  );
};

export default Input;
