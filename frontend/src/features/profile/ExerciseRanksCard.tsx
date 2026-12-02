import { Scale } from 'lucide-react';
import { ErrorBox, InfoPopover, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtNumber } from '@/lib/format';
import type { StrengthLiftRank } from '@/types/api';

const LIFT_STATUS_LABEL: Record<StrengthLiftRank['status'], string> = {
  NO_LIFT_DATA: 'Registra una serie de 1–10 repeticiones.',
  MISSING_WEIGHT: 'Completa tu peso corporal para ver la comparación.',
  MISSING_REFERENCE_PROFILE: 'Completa tu año de nacimiento y categoría de referencia en Perfil > Ajustes.',
  NO_COHORT: 'Aún no hay suficientes personas comparables para mostrar un percentil.',
  AVAILABLE: 'Comparación disponible.',
};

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
        <div className="flex items-center gap-1">
          <h2 className="font-semibold">Rangos por levantamiento</h2>
          <InfoPopover label="Información sobre rangos por levantamiento">
            Los máximos se estiman a partir de tus series; no necesitas realizar una prueba de máximo real.
          </InfoPopover>
        </div>
        <Scale className="size-4 text-gold" />
      </div>
      {isLoading ? <Spinner className="py-4" /> : null}
      {error != null && <ErrorBox message={apiError(error).message} />}
      {!isLoading && !error && !lifts?.some((lift) => lift.estimatedOneRmKg != null) && (
        <p className="py-3 text-sm text-muted">Aún no hay rangos de levantamiento.</p>
      )}
      {!!lifts?.length && (
        <div className="divide-y divide-divider">
          {lifts.map((lift, index) => (
            <div key={lift.lift} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{lift.name}</div>
                <div className="text-xs text-muted">{lift.levelName ?? LIFT_STATUS_LABEL[lift.status]}</div>
                {lift.estimatedOneRmKg != null && index === lifts.findIndex((item) => item.estimatedOneRmKg != null) && (
                  <div className="mt-1 text-[10px] text-subtle">El 1RM es un máximo estimado a partir de tus series, no una prueba de máximo real.</div>
                )}
              </div>
              <div className="text-right">
                <div className="font-semibold">{lift.estimatedOneRmKg == null ? '—' : `${fmtNumber(lift.estimatedOneRmKg, 1)} kg`}</div>
                <div className="text-[10px] text-muted">{lift.estimatedOneRmKg == null ? 'Sin 1RM estimado' : '1RM estimado'}</div>
                <div className="text-[11px] text-muted">{lift.level == null ? 'Sin nivel' : `Nivel ${lift.level}`}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
