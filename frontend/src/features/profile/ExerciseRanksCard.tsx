import { Scale } from 'lucide-react';
import { ErrorBox, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtNumber } from '@/lib/format';
import type { StrengthLiftRank } from '@/types/api';

export function ExerciseRanksCard({
  lifts,
  isLoading,
  error,
}: {
  lifts?: StrengthLiftRank[];
  isLoading: boolean;
  error?: unknown;
}) {
  return (
    <div className="card p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Rangos por levantamiento</h2>
        <Scale className="size-4 text-gold" />
      </div>
      {isLoading ? <Spinner className="py-4" /> : null}
      {error != null && <ErrorBox message={apiError(error).message} />}
      {!isLoading && !error && !lifts?.some((lift) => lift.estimatedOneRmKg != null) && (
        <p className="py-3 text-sm text-muted">Aún no hay rangos de levantamiento.</p>
      )}
      {!!lifts?.length && (
        <div className="divide-y divide-divider">
          {lifts.map((lift) => (
            <div key={lift.lift} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{lift.name}</div>
                <div className="text-xs text-muted">{lift.levelName ?? lift.status}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{lift.estimatedOneRmKg == null ? '—' : `${fmtNumber(lift.estimatedOneRmKg, 1)} kg`}</div>
                <div className="text-[11px] text-muted">{lift.level == null ? 'Sin nivel' : `Nivel ${lift.level}`}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
