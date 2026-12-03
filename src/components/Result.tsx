import { useEffect, useRef } from 'react';
import classes from './Result.module.css';

interface ResultProps {
  text: string;
}

const Result = ({ text }: ResultProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <section className={classes.stage}>
      <h2 className={classes.result} tabIndex={-1} ref={headingRef}>
        {text}
      </h2>
    </section>
  );
};

export default Result;
