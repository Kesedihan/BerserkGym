import type { SetType } from '@/types/api';

export const SET_TYPE_OPTIONS: { value: SetType; label: string; shortLabel: string }[] = [
  { value: 'NORMAL', label: 'Normal', shortLabel: 'N' },
  { value: 'WARMUP', label: 'Calentamiento (W)', shortLabel: 'W' },
  { value: 'DROPSET', label: 'Dropset (D)', shortLabel: 'D' },
  { value: 'FAILURE', label: 'Fallo (F)', shortLabel: 'F' },
];

export function shortSetType(type: SetType | undefined): string {
  return SET_TYPE_OPTIONS.find((option) => option.value === (type ?? 'NORMAL'))?.shortLabel ?? 'N';
}
