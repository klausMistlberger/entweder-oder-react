export const IDK_PROBABILITY = 0.05;
export const IDK_TEXT = 'IDK, decide for yourself! 😘';
export const EMPTY_OUTPUT = '•••';

export const pickResult = (values, random = Math.random) => {
  const filled = values.map((v) => v.trim()).filter(Boolean);
  if (filled.length === 0) return EMPTY_OUTPUT;
  if (random() < IDK_PROBABILITY) return IDK_TEXT;
  return filled[Math.floor(random() * filled.length)];
};
