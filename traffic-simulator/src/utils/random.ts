export const randomInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

export const randomFloat = (min: number, max: number, decimals = 2): number =>
  Number((Math.random() * (max - min) + min).toFixed(decimals));

export const pickOne = <T>(items: readonly T[]): T => items[randomInt(0, items.length - 1)];

export const weightedPick = <T>(items: Array<{ value: T; weight: number }>): T => {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  const target = Math.random() * totalWeight;
  let cursor = 0;

  for (const item of items) {
    cursor += item.weight;
    if (target <= cursor) return item.value;
  }

  return items[items.length - 1].value;
};

export const traceId = (prefix: string, sequence: number): string =>
  `${prefix}-${Date.now().toString(36)}-${sequence.toString(36).padStart(5, "0")}`;
