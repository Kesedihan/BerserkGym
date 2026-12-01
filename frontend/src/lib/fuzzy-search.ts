function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function maxDistance(length: number): number {
  if (length < 4) return 0;
  return length < 8 ? 1 : 2;
}

function distanceAtMost(left: string, right: string, limit: number): boolean {
  if (Math.abs(left.length - right.length) > limit) return false;
  const distance = Array.from({ length: left.length + 1 }, () => Array<number>(right.length + 1).fill(0));
  for (let i = 0; i <= left.length; i++) distance[i][0] = i;
  for (let j = 0; j <= right.length; j++) distance[0][j] = j;

  for (let i = 1; i <= left.length; i++) {
    for (let j = 1; j <= right.length; j++) {
      const substitution = left[i - 1] === right[j - 1] ? 0 : 1;
      distance[i][j] = Math.min(distance[i - 1][j] + 1, distance[i][j - 1] + 1, distance[i - 1][j - 1] + substitution);
      if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
        distance[i][j] = Math.min(distance[i][j], distance[i - 2][j - 2] + 1);
      }
    }
  }
  return distance[left.length][right.length] <= limit;
}

export function matchesFuzzySearch(query: string, ...values: string[]): boolean {
  if (!query.trim()) return true;
  const terms = normalize(query).split(' ').filter(Boolean);
  if (terms.length === 0) return false;
  const valueTerms = values.flatMap((value) => normalize(value).split(' ').filter(Boolean));
  return terms.every((term) => valueTerms.some((value) =>
    value.includes(term) || distanceAtMost(term, value, maxDistance(term.length)),
  ));
}
