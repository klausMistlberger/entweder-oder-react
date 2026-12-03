export const buildShareUrl = (
  values,
  base = window.location.origin + window.location.pathname
) =>
  base +
  '?' +
  new URLSearchParams(values.map((v, i) => [String(i), v])).toString();

export const parseShareParams = (search) => {
  const values = [...new URLSearchParams(search).entries()]
    .filter(([key]) => /^\d+$/.test(key))
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, value]) => value);
  return values.length >= 2 ? values : null;
};
