export function parseWeightKg(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) return null;
  const weight = Number(normalized);
  return Number.isFinite(weight) && weight >= 0 && weight <= 1000 ? weight : null;
}

export function normalizeWeightKg(value: number): number {
  return Math.round(Math.min(1000, Math.max(0, value)) * 2) / 2;
}

export function adjustWeightKg(value: number | null, delta: number): number {
  return normalizeWeightKg((value ?? 0) + delta);
}
