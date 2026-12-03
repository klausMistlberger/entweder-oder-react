export const IDK_PROBABILITY = 0.05;
export const IDK_TEXT = 'IDK, decide for yourself! 😘';
export const EMPTY_OUTPUT = '•••';

export const filledValues = (values: readonly string[]): string[] =>
  values.map((value) => value.trim()).filter(Boolean);

export const pickResult = (
  values: readonly string[],
  random: () => number = Math.random,
): string => {
  const filled = filledValues(values);
  if (filled.length === 0) return EMPTY_OUTPUT;
  if (random() < IDK_PROBABILITY) return IDK_TEXT;
  return filled[Math.floor(random() * filled.length)] ?? EMPTY_OUTPUT;
};
