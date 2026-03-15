export const formatRating = (value, { empty = '0/5', precision = 1 } = {}) => {
  if (value == null || value === '') {
    return empty;
  }

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return empty;
  }

  return `${numericValue.toFixed(precision)}/5`;
};
