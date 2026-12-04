import { useEffect, useRef } from 'react';
import classes from './Result.module.css';

interface ResultProps {
  text: string;
  options: readonly string[];
  idk: boolean;
}

const Result = ({ text, options, idk }: ResultProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <section className={classes.stage}>
      {!idk && <p className={classes.eyebrow}>The answer is</p>}
      <h2 className={classes.result} tabIndex={-1} ref={headingRef}>
        {text}
      </h2>
      <div className={classes.burst} aria-hidden="true">
        <span className={classes.ring} />
        {Array.from({ length: 8 }, (_, i) => (
          <span
            className={classes.spark}
            style={{ '--angle': `${i * 45}deg` } as React.CSSProperties}
            key={i}
          />
        ))}
      </div>
      <ul className={classes.chips} aria-label="Options">
        {options.map((option, index) => (
          <li
            className={`${classes.chip}${idk ? '' : ` ${option === text ? classes.win : classes.out}`}`}
            aria-current={!idk && option === text ? 'true' : undefined}
            key={index}
          >
            {!idk && option !== text ? <s>{option}</s> : option}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Result;
