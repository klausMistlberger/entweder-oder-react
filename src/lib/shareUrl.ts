export const buildShareUrl = (
  values: readonly string[],
  base: string = window.location.origin + window.location.pathname,
): string =>
  base +
  '?' +
  new URLSearchParams(values.map((v, i) => [String(i), v])).toString();

export const parseShareParams = (search: string): string[] | null => {
  const values = [...new URLSearchParams(search).entries()]
    .filter(([key]) => /^\d+$/.test(key))
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, value]) => value);
  return values.length >= 2 ? values : null;
};
