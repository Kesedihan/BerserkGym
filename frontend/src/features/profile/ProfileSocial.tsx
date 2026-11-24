import { useEffect, useState } from 'react';
import { Camera, Lock, Plus, Trash2, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDeleteStory, usePublicConnections, useStories, useUploadStory } from '@/api/hooks';
import { Avatar, Button, ErrorBox, Input, Sheet, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import type { ProfileConnectionType, UserSummary } from '@/types/api';

export function ProfileConnectionsSheet({
  profileId,
  open,
  onClose,
  initialType,
}: {
  profileId: number;
  open: boolean;
  onClose: () => void;
  initialType: ProfileConnectionType;
}) {
  const [type, setType] = useState(initialType);
  const [page, setPage] = useState(0);
  const [loadedConnections, setLoadedConnections] = useState<UserSummary[]>([]);
  const connections = usePublicConnections(open ? profileId : undefined, type, page);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setType(initialType);
      setPage(0);
    }
  }, [open, initialType]);
  useEffect(() => {
    setLoadedConnections([]);
  }, [profileId, type]);
  useEffect(() => {
    if (connections.data) {
      setLoadedConnections((previous) => page === 0 ? connections.data! : [...previous, ...connections.data!]);
    }
  }, [connections.data, page]);

  const selectType = (next: ProfileConnectionType) => {
    setType(next);
    setPage(0);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={type === 'FRIENDS' ? 'Amigos' : type === 'FOLLOWERS' ? 'Seguidores' : 'Siguiendo'}
      eyebrow="Comunidad"
    >
      <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1">
        {([
          ['FRIENDS', 'Amigos'],
          ['FOLLOWERS', 'Seguidores'],
          ['FOLLOWING', 'Siguiendo'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={type === value}
            onClick={() => selectType(value)}
            className={`rounded-lg px-2 py-2 text-xs font-semibold ${type === value ? 'bg-brand-soft text-[#ff8a80]' : 'text-muted'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {connections.isLoading ? <Spinner className="py-8" /> : null}
      {connections.error ? <ErrorBox message={apiError(connections.error).message} /> : null}
      {!connections.isLoading && !connections.error && !loadedConnections.length && (
        <p className="py-8 text-center text-sm text-muted">Todavía no hay usuarios en esta lista.</p>
      )}
      <div className="divide-y divide-line">
        {loadedConnections.map((user) => (
          <ConnectionRow key={user.id} user={user} onClick={() => { onClose(); navigate(`/users/${user.id}`); }} />
        ))}
      </div>
      {connections.data?.length === 20 && (
        <Button block variant="secondary" className="mt-4" onClick={() => setPage((current) => current + 1)}>
          Ver más
        </Button>
      )}
    </Sheet>
  );
}

function ConnectionRow({ user, onClick }: { user: UserSummary; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 py-3 text-left">
      <Avatar initials={user.initials} url={user.avatarUrl} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{user.nickname}</span>
        <span className="block truncate text-xs text-muted">{user.fullName}</span>
      </span>
      <UserRound className="size-4 text-muted" />
    </button>
  );
}

export function ProfileStories({
  profileId,
  owner,
  canView,
}: {
  profileId: number;
  owner: boolean;
  canView: boolean;
}) {
  const stories = useStories(canView ? profileId : undefined);
  const upload = useUploadStory(profileId);
  const remove = useDeleteStory(profileId);
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewerId, setViewerId] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const selected = stories.data?.find((story) => story.id === viewerId);

  const chooseFile = (selectedFile: File | undefined) => {
    if (!selectedFile) return;
    if (selectedFile.size > 30 * 1024 * 1024) {
      setFileError('El archivo no puede superar 30 MB.');
      return;
    }
    const supported = ['image/jpeg', 'image/png', 'image/webp'];
    if (!supported.includes(selectedFile.type)) {
      setFileError('Usa una foto JPG, PNG o WebP.');
      return;
    }
    setFileError(null);
    setFile(selectedFile);
  };

  const publish = async () => {
    if (!file) return;
    upload.mutate({ file, caption: caption.trim() || undefined }, {
      onSuccess: () => {
        setComposerOpen(false);
        setFile(null);
        setCaption('');
      },
    });
  };

  const deleteSelected = () => {
    if (!selected) return;
    remove.mutate(selected.id, { onSuccess: () => setViewerId(null) });
  };

  if (!owner && !canView) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-muted">
        <Lock className="size-4" /> Sigue a esta persona o agrega su amistad para ver sus historias.
      </div>
    );
  }
  if (!owner && !stories.data?.length && !stories.isLoading && !stories.error) return null;

  return (
    <section className="mt-4">
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
        {owner && (
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="flex w-20 shrink-0 flex-col items-center gap-1.5"
          >
            <span className="grid size-16 place-items-center rounded-full border border-line bg-surface text-brand">
              <Plus className="size-7" />
            </span>
            <span className="text-xs text-muted">Nueva</span>
          </button>
        )}
        {stories.data?.map((story) => (
          <button
            key={story.id}
            type="button"
            onClick={() => setViewerId(story.id)}
            className="flex w-20 shrink-0 flex-col items-center gap-1.5"
          >
            <span className="grid size-16 place-items-center overflow-hidden rounded-full border-2 border-brand bg-surface">
              {story.mediaType === 'IMAGE'
                ? <img src={story.mediaUrl} alt="" className="size-full object-cover" />
                : <video src={story.mediaUrl} muted playsInline className="size-full object-cover" />}
            </span>
            <span className="max-w-full truncate text-xs text-muted">{owner ? fmtDate(story.createdAt, { day: 'numeric', month: 'short' }) : 'Historia'}</span>
          </button>
        ))}
        {stories.isLoading && <Spinner className="py-4" />}
        {stories.error && <ErrorBox message={apiError(stories.error).message} />}
      </div>

      <Sheet open={composerOpen} onClose={() => setComposerOpen(false)} title="Nueva historia" eyebrow="Foto">
        <div className="space-y-4">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-4 text-sm font-semibold text-muted">
            <Camera className="size-5 text-brand" />
            {file?.name ?? 'Elegir foto'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => {
                chooseFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = '';
              }}
            />
          </label>
          <Input value={caption} maxLength={300} onChange={(event) => setCaption(event.target.value)} placeholder="Escribe algo (opcional)" />
          <p className="text-xs text-subtle">Historias permanentes, visibles solo para tus seguidores y amigos. Fotos de hasta 30 MB.</p>
          {fileError && <p role="alert" className="text-sm text-danger">{fileError}</p>}
          <ErrorBox message={upload.error ? apiError(upload.error).message : null} />
          <Button block loading={upload.isPending} disabled={!file} onClick={() => void publish()}>
            Publicar historia
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={selected !== undefined}
        onClose={() => setViewerId(null)}
        title={selected?.caption || 'Historia'}
        eyebrow={selected ? fmtDate(selected.createdAt) : undefined}
        footer={owner && selected ? (
          <Button block variant="danger" loading={remove.isPending} icon={<Trash2 className="size-4" />} onClick={deleteSelected}>
            Borrar historia
          </Button>
        ) : undefined}
      >
        {selected?.mediaType === 'IMAGE' && (
          <img src={selected.mediaUrl} alt={selected.caption ?? 'Historia'} className="max-h-[70dvh] w-full rounded-xl object-contain" />
        )}
        {selected?.mediaType === 'VIDEO' && (
          <video src={selected.mediaUrl} controls autoPlay playsInline className="max-h-[70dvh] w-full rounded-xl bg-black" />
        )}
        {selected?.caption && <p className="mt-3 text-sm text-muted">{selected.caption}</p>}
        {remove.error && <div className="mt-3"><ErrorBox message={apiError(remove.error).message} /></div>}
      </Sheet>
    </section>
  );
}

