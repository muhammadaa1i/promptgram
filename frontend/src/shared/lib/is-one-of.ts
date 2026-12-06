/** A type guard for a fixed list of names, e.g. the fields of a form. */
export function isOneOf<T extends string>(list: readonly T[]) {
  return (name: string | null): name is T => list.some((item) => item === name);
}
