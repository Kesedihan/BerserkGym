import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Dumbbell, Plus, Search, Trash2 } from 'lucide-react';
import { useDeferredValue, useEffect, useState } from 'react';
import { useEquipment, useExercise, useExerciseFilters, useExercises } from '@/api/hooks';
import { AdminHeader } from '@/components/layout/AppHeader';
import { ImageGalleryUpload } from '@/components/ImageUpload';
import { VideoUploadField } from '@/components/VideoUpload';
import { Badge, Button, EmptyState, ErrorBox, Field, Input, PageTitle, Select, Sheet, Spinner, TextArea, Toggle } from '@/components/ui';
import { api, apiError } from '@/lib/api';
import { MECHANIC_LABEL, MUSCLE_LABEL } from '@/lib/labels';
import type { Exercise, Mechanic, MuscleGroup } from '@/types/api';
import { AdminMenu } from './AdminMenu';
import { ExerciseThumb } from '../training/ExerciseRow';

type LiftKey = NonNullable<Exercise['liftKey']>;

const LIFT_LABEL: Record<LiftKey, string> = { BENCH: 'Press banca', SQUAT: 'Sentadilla', DEADLIFT: 'Peso muerto' };
const MUSCLE_GROUPS = (Object.keys(MUSCLE_LABEL) as MuscleGroup[]).filter((muscle) => muscle !== 'ARMS' && muscle !== 'LEGS');

/** Catálogo de ejercicios (RF-07): alta, edición y retirada. Los atletas lo ven en «Ejercicios» y al crear rutinas. */
export default function ExercisesAdminPage() {
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | ''>('');
  const [limit, setLimit] = useState(60);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const deferredQ = useDeferredValue(q);
  const { data, isLoading, error } = useExercises({ q: deferredQ, muscle: muscle || undefined });
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<{ ex: Exercise | null } | null>(null);
  const visible = data?.slice(0, limit) ?? [];
  const allVisibleSelected = visible.length > 0 && visible.every((exercise) => selectedIds.includes(exercise.id));
  const removeSelected = useMutation({
    mutationFn: (exerciseIds: number[]) => api.delete('/admin/exercises', { data: { exerciseIds } }),
    onSuccess: async () => {
      setSelectedIds([]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['exercises'] }),
        queryClient.invalidateQueries({ queryKey: ['exercise-filters'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'equipment'] }),
      ]);
    },
  });

  useEffect(() => {
    setLimit(60);
    setSelectedIds([]);
  }, [deferredQ, muscle]);

  return (
    <div>
      <AdminHeader action={<AdminMenu />} back={{ label: 'Equipos', to: '/admin/equipment' }} />
      <PageTitle title="Catálogo de ejercicios." subtitle="Lo que los atletas pueden añadir a sus rutinas." />

      <Input className="mt-6" icon={<Search className="size-5" />} placeholder="Buscar ejercicio o máquina" value={q} onChange={(e) => setQ(e.target.value)} />
      <Select
        className="mt-3"
        value={muscle}
        onChange={(v) => setMuscle(v as MuscleGroup | '')}
        active={!!muscle}
        options={[{ value: '', label: 'Todos los músculos' }, ...(Object.keys(MUSCLE_LABEL) as MuscleGroup[]).map((m) => ({ value: m, label: MUSCLE_LABEL[m] }))]}
      />

      <div className="mb-3 mt-8 flex items-end justify-between">
        <h2 className="display text-[26px]">Ejercicios{data ? ` · ${data.length}` : ''}</h2>
        <button onClick={() => setEditing({ ex: null })} className="flex items-center gap-1 pb-1 text-xs text-[#ff6f61]">
          <Plus className="size-3.5" /> Nuevo ejercicio
        </button>
      </div>

      {visible.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex min-h-11 items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={() => setSelectedIds((current) => {
                const next = new Set(current);
                if (allVisibleSelected) visible.forEach((exercise) => next.delete(exercise.id));
                else visible.forEach((exercise) => next.add(exercise.id));
                return [...next];
              })}
              className="size-4 accent-[#d32f2f]"
            />
            Seleccionar los {visible.length} visibles
          </label>
          {selectedIds.length > 0 && (
            <Button
              size="sm"
              variant="danger"
              loading={removeSelected.isPending}
              icon={<Trash2 className="size-4" />}
              onClick={() => {
                if (window.confirm(`¿Retirar ${selectedIds.length} ejercicios del catálogo? No aparecerán en nuevas rutinas, pero se conservarán en las rutinas e historiales existentes.`)) {
                  removeSelected.mutate(selectedIds);
                }
              }}
            >
              Retirar seleccionados · {selectedIds.length}
            </Button>
          )}
        </div>
      )}

      <ErrorBox message={removeSelected.error ? apiError(removeSelected.error).message : null} />

      {isLoading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox message={apiError(error).message} />
      ) : !data?.length ? (
        <EmptyState icon={<Dumbbell className="size-6" />} title="Sin resultados" text="Prueba con otra búsqueda o crea un ejercicio nuevo." />
      ) : (
        <div className="space-y-2">
          {visible.map((e) => (
            <div key={e.id} className="card flex items-center gap-3 p-3">
              <input
                type="checkbox"
                checked={selectedIds.includes(e.id)}
                onChange={() => setSelectedIds((current) =>
                  current.includes(e.id) ? current.filter((id) => id !== e.id) : [...current, e.id],
                )}
                aria-label={`Seleccionar ${e.name}`}
                className="size-4 shrink-0 accent-[#d32f2f]"
              />
              <button onClick={() => setEditing({ ex: e })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <ExerciseThumb exercise={e} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{e.name}</div>
                  <div className="truncate text-xs text-muted">
                    {MUSCLE_LABEL[e.muscleGroup]} · {MECHANIC_LABEL[e.mechanic]} · {e.equipmentType}
                    {e.equipmentCode ? ` · ${e.equipmentCode}` : ''}
                  </div>
                </div>
                {!e.available && <Badge tone="warn">No disponible</Badge>}
                <ChevronRight className="size-5 shrink-0 text-subtle" />
              </button>
            </div>
          ))}
        </div>
      )}
      {data && visible.length < data.length && (
        <Button variant="secondary" block className="mt-4" onClick={() => setLimit((current) => current + 60)}>
          Cargar más · {data.length - visible.length} restantes
        </Button>
      )}

      {editing && <ExerciseSheet key={editing.ex?.id ?? 'new'} ex={editing.ex} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ExerciseSheet({ ex, onClose }: { ex: Exercise | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: equipment } = useEquipment();
  const { data: exerciseDetails } = useExercise(ex?.id);
  const { data: filters } = useExerciseFilters();
  const { data: all } = useExercises();
  const [form, setForm] = useState({
    name: ex?.name ?? '',
    muscleGroup: (ex?.muscleGroup ?? 'CHEST') as MuscleGroup,
    mechanic: (ex?.mechanic ?? 'COMPOUND') as Mechanic,
    equipmentType: ex?.equipmentType ?? '',
    equipmentId: ex?.equipmentId ? String(ex.equipmentId) : '',
    alternativeId: ex?.alternativeId ? String(ex.alternativeId) : '',
    liftKey: (ex?.liftKey ?? '') as LiftKey | '',
    description: ex?.description ?? '',
    rankable: ex?.rankable ?? true,
  });
  const [images, setImages] = useState<string[]>(
    ex?.imageUrls?.length ? ex.imageUrls : ex?.imageUrl ? [ex.imageUrl] : [],
  );
  const [videoLink, setVideoLink] = useState(
    ex?.videoUrl && !ex.videoUrl.startsWith('exercises/') ? ex.videoUrl : '',
  );
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [removeUploadedVideo, setRemoveUploadedVideo] = useState(false);
  const [videoTouched, setVideoTouched] = useState(false);
  const [persistedExerciseId, setPersistedExerciseId] = useState(ex?.id);
  const [editedInstructions, setEditedInstructions] = useState<string>();
  const instructions = editedInstructions ?? exerciseDetails?.instructionsEs ?? '';
  const uploadedVideoUrl = exerciseDetails?.videoUrl?.startsWith('exercises/')
    ? exerciseDetails.videoUrl
    : null;
  useEffect(() => {
    if (exerciseDetails && !videoTouched) {
      setVideoLink(exerciseDetails.videoUrl?.startsWith('exercises/') ? '' : exerciseDetails.videoUrl ?? '');
    }
  }, [exerciseDetails, videoTouched]);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const done = () => {
    qc.invalidateQueries({ queryKey: ['exercises'] });
    qc.invalidateQueries({ queryKey: ['exercise-filters'] });
    qc.invalidateQueries({ queryKey: ['admin', 'equipment'] });
    onClose();
  };
  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: form.name.trim(),
        muscleGroup: form.muscleGroup,
        mechanic: form.mechanic,
        equipmentType: form.equipmentType.trim(),
        equipmentId: form.equipmentId ? Number(form.equipmentId) : null,
        alternativeId: form.alternativeId ? Number(form.alternativeId) : null,
        liftKey: form.liftKey || null,
        description: form.description.trim() || null,
        ...(editedInstructions === undefined ? {} : { instructionsEs: editedInstructions.trim() }),
        imageUrl: images[0] ?? null,
        imageUrls: images,
        videoUrl: videoFile ? null : videoLink.trim() || null,
        rankable: form.rankable,
      };
      const currentExerciseId = persistedExerciseId ?? ex?.id;
      const response = currentExerciseId
        ? await api.put<Exercise>(`/admin/exercises/${currentExerciseId}`, body)
        : await api.post<Exercise>('/admin/exercises', body);
      const exerciseId = response.data.id;
      setPersistedExerciseId(exerciseId);
      if (videoFile) {
        const upload = new FormData();
        upload.append('video', videoFile);
        await api.post(`/admin/exercises/${exerciseId}/video`, upload);
      } else if (removeUploadedVideo && uploadedVideoUrl) {
        await api.delete(`/admin/exercises/${exerciseId}/video`);
      }
      return response;
    },
    onSuccess: done,
  });
  const remove = useMutation({ mutationFn: () => api.delete(`/admin/exercises/${ex!.id}`), onSuccess: done });

  const valid = form.name.trim() && form.equipmentType.trim();

  return (
    <Sheet open onClose={onClose} title={ex ? 'Editar ejercicio' : 'Nuevo ejercicio'} eyebrow="Catálogo">
      <div className="space-y-4">
        <Field label="Nombre">
          <Input value={form.name} maxLength={150} onChange={(e) => set('name', e.target.value)} placeholder="Press inclinado con mancuernas" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Músculo">
            <Select
              value={form.muscleGroup}
              onChange={(v) => set('muscleGroup', v as MuscleGroup)}
              options={MUSCLE_GROUPS.map((m) => ({ value: m, label: MUSCLE_LABEL[m] }))}
            />
          </Field>
          <Field label="Mecánica">
            <Select
              value={form.mechanic}
              onChange={(v) => set('mechanic', v as Mechanic)}
              options={(Object.keys(MECHANIC_LABEL) as Mechanic[]).map((m) => ({ value: m, label: MECHANIC_LABEL[m] }))}
            />
          </Field>
        </div>
        <Field label="Tipo de equipo" hint="Mancuerna, Barra, Polea, Peso corporal...">
          <Input value={form.equipmentType} maxLength={60} list="equipment-types" onChange={(e) => set('equipmentType', e.target.value)} placeholder="Mancuerna" />
          <datalist id="equipment-types">
            {filters?.equipmentTypes.map((t) => <option key={t} value={t} />)}
          </datalist>
        </Field>
        <Field label="Máquina de la sala (opcional)" hint="Si la máquina entra en mantenimiento, el ejercicio se marca como no disponible.">
          <Select
            value={form.equipmentId}
            onChange={(v) => set('equipmentId', v)}
            options={[{ value: '', label: 'Ninguna' }, ...(equipment?.items ?? []).map((e) => ({ value: String(e.id), label: `${e.code} · ${e.name}` }))]}
          />
        </Field>
        <Field label="Alternativa (opcional)" hint="Se sugiere cuando este ejercicio no está disponible.">
          <Select
            value={form.alternativeId}
            onChange={(v) => set('alternativeId', v)}
            options={[{ value: '', label: 'Ninguna' }, ...(all ?? []).filter((a) => a.id !== ex?.id).map((a) => ({ value: String(a.id), label: a.name }))]}
          />
        </Field>
        <Field label="Levantamiento principal (opcional)" hint="Cuenta para los rankings de fuerza.">
          <Select
            value={form.liftKey}
            onChange={(v) => set('liftKey', v as LiftKey | '')}
            options={[{ value: '', label: 'Ninguno' }, ...(Object.keys(LIFT_LABEL) as LiftKey[]).map((k) => ({ value: k, label: LIFT_LABEL[k] }))]}
          />
        </Field>
        <Field label="Descripción (opcional)">
          <TextArea rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <Field label="Pasos para realizarlo (opcional)" hint="Escribe un paso por línea. Se mostrarán en los detalles del ejercicio.">
          <TextArea
            rows={4}
            maxLength={6000}
            value={instructions}
            onChange={(event) => setEditedInstructions(event.target.value)}
            placeholder={'Colócate en la posición inicial.\nRealiza el movimiento de forma controlada.\nVuelve lentamente.'}
          />
        </Field>
        <VideoUploadField
          value={videoFile || removeUploadedVideo ? null : videoLink || uploadedVideoUrl}
          file={videoFile}
          onFileChange={(file) => {
            setVideoFile(file);
            setVideoTouched(true);
            setRemoveUploadedVideo(false);
            if (file) setVideoLink('');
          }}
          onRemove={() => {
            setVideoFile(null);
            setVideoLink('');
            setVideoTouched(true);
            setRemoveUploadedVideo(true);
          }}
        />
        <Field label="Enlace de video (opcional)" hint="También puedes pegar un enlace público de YouTube u otro sitio.">
          <Input
            type="url"
            maxLength={2048}
            value={videoLink}
            onChange={(event) => {
              setVideoLink(event.target.value);
              setVideoFile(null);
              setVideoTouched(true);
              setRemoveUploadedVideo(false);
            }}
            placeholder="https://youtu.be/..."
          />
        </Field>
        <div className="card flex items-center justify-between gap-4 p-4">
          <div>
            <div className="font-semibold">Suma a rangos musculares</div>
            <div className="text-xs text-muted">Desactiva esto para cardio u otros ejercicios sin carga muscular.</div>
          </div>
          <Toggle checked={form.rankable} onChange={(value) => set('rankable', value)} />
        </div>
        <ImageGalleryUpload value={images} onChange={setImages} maxImages={3} label="Imágenes del ejercicio" />

        <ErrorBox message={save.error ? apiError(save.error).message : remove.error ? apiError(remove.error).message : null} />
        <Button block loading={save.isPending} disabled={!valid} onClick={() => save.mutate()}>
          {ex ? 'Guardar cambios' : 'Añadir ejercicio'}
        </Button>
        {ex && (
          <Button
            variant="danger"
            block
            loading={remove.isPending}
            onClick={() => window.confirm(`¿Retirar «${ex.name}» del catálogo? Las rutinas e historiales existentes no se pierden.`) && remove.mutate()}
            icon={<Trash2 className="size-4" />}
          >
            Retirar del catálogo
          </Button>
        )}
      </div>
    </Sheet>
  );
}
