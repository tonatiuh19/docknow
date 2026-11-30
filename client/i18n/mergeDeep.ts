type PlainObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is PlainObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Deep-merge locale objects; later sources override earlier ones at leaf keys. */
export function mergeDeep(...objects: PlainObject[]): PlainObject {
  const result: PlainObject = {};

  for (const source of objects) {
    for (const key of Object.keys(source)) {
      const nextValue = source[key];
      const currentValue = result[key];

      if (isPlainObject(currentValue) && isPlainObject(nextValue)) {
        result[key] = mergeDeep(
          currentValue as PlainObject,
          nextValue as PlainObject,
        );
      } else if (nextValue !== undefined) {
        result[key] = nextValue;
      }
    }
  }

  return result;
}
