// Iedereen tegen iedereen, volgens de cirkelmethode: teams krijgen zo evenwichtig rust
export function roundRobin(items) {
  const list = items.length % 2 ? [...items, null] : [...items];
  const n = list.length;
  const pairs = [];
  for (let round = 0; round < n - 1; round++) {
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a !== null && b !== null) pairs.push([a, b]);
    }
    list.splice(1, 0, list.pop());
  }
  return pairs;
}
