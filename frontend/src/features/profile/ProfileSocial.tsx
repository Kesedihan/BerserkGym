import { useEffect, useState } from 'react';
import { Camera, Folder, FolderPlus, Lock, Plus, Trash2, UserRound } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  useCreateStoryCollection,
  useDeleteStory,
  useDeleteStoryCollection,
  usePublicConnections,
  useReplaceStoryCollectionStories,
  useReplaceStoryCollections,
  useStories,
  useStoriesEnabled,
  useStoryCollections,
  useUploadStory,
} from '@/api/hooks';
import { Avatar, Button, ErrorBox, Input, Sheet, Spinner } from '@/components/ui';
import { apiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { compressImageFile } from '@/lib/image-upload';
import type { ProfileConnectionType, StoryCollection, UserSummary } from '@/types/api';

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
  const location = useLocation();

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
      <div className="divide-y divide-divider">
        {loadedConnections.map((user) => (
          <ConnectionRow key={user.id} user={user} onClick={() => { onClose(); navigate(`/users/${user.id}`, { state: { returnTo: `${location.pathname}${location.search}${location.hash}` } }); }} />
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
  const storiesFeature = useStoriesEnabled();
  const isStoriesEnabled = storiesFeature.data === true && !storiesFeature.isFetching;
  const stories = useStories(isStoriesEnabled && canView ? profileId : undefined);
  const collections = useStoryCollections(isStoriesEnabled && canView ? profileId : undefined);
  const upload = useUploadStory(profileId);
  const remove = useDeleteStory(profileId);
  const createCollection = useCreateStoryCollection(profileId);
  const replaceCollectionStories = useReplaceStoryCollectionStories(profileId);
  const replaceStoryCollections = useReplaceStoryCollections(profileId);
  const deleteCollection = useDeleteStoryCollection(profileId);
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewerId, setViewerId] = useState<number | null>(null);
  const [collectionViewerId, setCollectionViewerId] = useState<number | null>(null);
  const [collectionEditor, setCollectionEditor] = useState<{ id: number | null; name: string } | null>(null);
  const [selectedStoryIds, setSelectedStoryIds] = useState<number[]>([]);
  const [organizeStoryId, setOrganizeStoryId] = useState<number | null>(null);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<number[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [caption, setCaption] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const selected = stories.data?.find((story) => story.id === viewerId);
  const selectedCollection = collections.data?.find((collection) => collection.id === collectionViewerId);
  const organizedStoryIds = new Set(collections.data?.flatMap((collection) => collection.stories.map((story) => story.id)) ?? []);
  const ungroupedStories = stories.data?.filter((story) => !organizedStoryIds.has(story.id)) ?? [];

  const openCollectionEditor = (collection?: StoryCollection, storyIds: number[] = []) => {
    createCollection.reset();
    replaceCollectionStories.reset();
    setCollectionViewerId(null);
    setOrganizeStoryId(null);
    setCollectionEditor({ id: collection?.id ?? null, name: collection?.name ?? '' });
    setSelectedStoryIds(collection?.stories.map((story) => story.id) ?? storyIds);
  };

  const openStoryOrganizer = (storyId: number) => {
    setSelectedCollectionIds(collections.data
      ?.filter((collection) => collection.stories.some((story) => story.id === storyId))
      .map((collection) => collection.id) ?? []);
    setViewerId(null);
    setOrganizeStoryId(storyId);
  };

  const saveCollection = () => {
    if (!collectionEditor || !collectionEditor.name.trim()) return;
    const onSuccess = () => setCollectionEditor(null);
    if (collectionEditor.id === null) {
      createCollection.mutate({ name: collectionEditor.name.trim(), storyIds: selectedStoryIds }, { onSuccess });
    } else {
      replaceCollectionStories.mutate({
        collectionId: collectionEditor.id,
        name: collectionEditor.name.trim(),
        storyIds: selectedStoryIds,
      }, { onSuccess });
    }
  };

  const chooseFile = async (selectedFile: File | undefined) => {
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
    setFile(null);
    setIsProcessingImage(true);
    try {
      const webp = await compressImageFile(selectedFile, {
        maxBytes: 8_000_000,
        maxDimension: 1920,
        maxFileBytes: 30_000_000,
      });
      setFileError(null);
      setFile(webp);
    } catch (cause) {
      setFileError(cause instanceof Error ? cause.message : 'No se pudo procesar la foto.');
    } finally {
      setIsProcessingImage(false);
    }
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

  if (storiesFeature.isLoading || storiesFeature.isFetching) return null;
  if (storiesFeature.error) return <ErrorBox message={apiError(storiesFeature.error).message} />;
  if (!isStoriesEnabled) return null;

  if (!owner && !canView) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs text-muted">
        <Lock className="size-4" /> Sigue a esta persona o agrega su amistad para ver sus historias.
      </div>
    );
  }
  if (!owner && !stories.data?.length && !collections.data?.length
    && !stories.isLoading && !collections.isLoading && !stories.error && !collections.error) return null;

  return (
    <section className="mt-4">
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
        {owner && (
          <>
            <button type="button" onClick={() => setComposerOpen(true)} className="flex w-20 shrink-0 flex-col items-center gap-1.5">
              <span className="grid size-16 place-items-center rounded-full border border-line bg-surface text-brand">
                <Plus className="size-7" />
              </span>
              <span className="text-xs text-muted">Historia</span>
            </button>
            <button type="button" onClick={() => openCollectionEditor()} className="flex w-20 shrink-0 flex-col items-center gap-1.5">
              <span className="grid size-16 place-items-center rounded-full border border-line bg-surface text-brand">
                <FolderPlus className="size-6" />
              </span>
              <span className="text-xs text-muted">Nueva lista</span>
            </button>
          </>
        )}
        {collections.data?.map((collection) => (
          <button
            key={collection.id}
            type="button"
            onClick={() => setCollectionViewerId(collection.id)}
            className="flex w-20 shrink-0 flex-col items-center gap-1.5"
          >
            <span className="grid size-16 place-items-center overflow-hidden rounded-full border-2 border-brand bg-surface">
              {collection.stories[0]?.mediaType === 'IMAGE'
                ? <img src={collection.stories[0].mediaUrl} alt="" className="size-full object-cover" />
                : collection.stories[0]?.mediaType === 'VIDEO'
                  ? <video src={collection.stories[0].mediaUrl} muted playsInline className="size-full object-cover" />
                  : <Folder className="size-6 text-brand" />}
            </span>
            <span className="max-w-full truncate text-xs text-muted">{collection.name}</span>
          </button>
        ))}
        {ungroupedStories.map((story) => (
          <button key={story.id} type="button" onClick={() => setViewerId(story.id)} className="flex w-20 shrink-0 flex-col items-center gap-1.5">
            <span className="grid size-16 place-items-center overflow-hidden rounded-full border-2 border-brand bg-surface">
              {story.mediaType === 'IMAGE'
                ? <img src={story.mediaUrl} alt="" className="size-full object-cover" />
                : <video src={story.mediaUrl} muted playsInline className="size-full object-cover" />}
            </span>
            <span className="max-w-full truncate text-xs text-muted">{owner ? fmtDate(story.createdAt, { day: 'numeric', month: 'short' }) : 'Historia'}</span>
          </button>
        ))}
        {(stories.isLoading || collections.isLoading) && <Spinner className="py-4" />}
        {stories.error && <ErrorBox message={apiError(stories.error).message} />}
        {collections.error && <ErrorBox message={apiError(collections.error).message} />}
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
              disabled={isProcessingImage || upload.isPending}
              onChange={(event) => {
                void chooseFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = '';
              }}
            />
          </label>
          <Input value={caption} maxLength={300} onChange={(event) => setCaption(event.target.value)} placeholder="Escribe algo (opcional)" />
          <p className="text-xs text-subtle">Historias permanentes, visibles solo para tus seguidores y amigos. La foto se convierte a WebP y se comprime antes de subirla.</p>
          {isProcessingImage && <p role="status" className="text-sm font-semibold text-brand">Optimizando foto…</p>}
          {fileError && <p role="alert" className="text-sm text-danger">{fileError}</p>}
          <ErrorBox message={upload.error ? apiError(upload.error).message : null} />
          <Button block loading={upload.isPending} disabled={!file || isProcessingImage} onClick={() => void publish()}>
            Publicar historia
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={selectedCollection !== undefined}
        onClose={() => setCollectionViewerId(null)}
        title={selectedCollection?.name ?? 'Lista de historias'}
        eyebrow={selectedCollection ? `${selectedCollection.stories.length} historias` : undefined}
        footer={owner && selectedCollection ? (
          <div className="space-y-2">
            <Button block variant="secondary" icon={<FolderPlus className="size-4" />} onClick={() => openCollectionEditor(selectedCollection)}>
              Editar lista
            </Button>
            <Button
              block
              variant="danger"
              loading={deleteCollection.isPending}
              icon={<Trash2 className="size-4" />}
              onClick={() => deleteCollection.mutate(selectedCollection.id, { onSuccess: () => setCollectionViewerId(null) })}
            >
              Borrar lista
            </Button>
          </div>
        ) : undefined}
      >
        {selectedCollection?.stories.length ? (
          <div className="grid grid-cols-3 gap-2">
            {selectedCollection.stories.map((story) => (
              <button
                key={story.id}
                type="button"
                onClick={() => {
                  setCollectionViewerId(null);
                  setViewerId(story.id);
                }}
                className="aspect-square overflow-hidden rounded-xl bg-surface-2"
              >
                {story.mediaType === 'IMAGE'
                  ? <img src={story.mediaUrl} alt={story.caption ?? ''} className="size-full object-cover" />
                  : <video src={story.mediaUrl} muted playsInline className="size-full object-cover" />}
              </button>
            ))}
          </div>
        ) : <p className="py-6 text-center text-sm text-muted">Esta lista todavía no tiene historias.</p>}
        {deleteCollection.error && <div className="mt-3"><ErrorBox message={apiError(deleteCollection.error).message} /></div>}
      </Sheet>

      <Sheet
        open={collectionEditor !== null}
        onClose={() => setCollectionEditor(null)}
        title={collectionEditor?.id === null ? 'Nueva lista' : 'Editar lista'}
        eyebrow="Historias destacadas"
        footer={(
          <Button
            block
            loading={createCollection.isPending || replaceCollectionStories.isPending}
            disabled={!collectionEditor?.name.trim()}
            onClick={saveCollection}
          >
            Guardar lista
          </Button>
        )}
      >
        <div className="space-y-4">
          <Input
            value={collectionEditor?.name ?? ''}
            maxLength={60}
            onChange={(event) => setCollectionEditor((current) => current ? { ...current, name: event.target.value } : current)}
            placeholder="Nombre de la lista"
          />
          <p className="text-xs text-muted">Selecciona las historias que quieres incluir. Una historia puede aparecer en varias listas.</p>
          {stories.data?.length ? (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {stories.data.map((story) => (
                <label key={story.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface-2 p-2">
                  <input
                    type="checkbox"
                    checked={selectedStoryIds.includes(story.id)}
                    onChange={(event) => setSelectedStoryIds((current) => event.target.checked
                      ? [...current, story.id]
                      : current.filter((id) => id !== story.id))}
                  />
                  {story.mediaType === 'IMAGE'
                    ? <img src={story.mediaUrl} alt="" className="size-10 rounded-lg object-cover" />
                    : <video src={story.mediaUrl} muted playsInline className="size-10 rounded-lg object-cover" />}
                  <span className="truncate text-sm">{story.caption || fmtDate(story.createdAt, { day: 'numeric', month: 'short' })}</span>
                </label>
              ))}
            </div>
          ) : <p className="text-sm text-muted">Publica una historia para agregarla a esta lista.</p>}
          <ErrorBox message={createCollection.error ? apiError(createCollection.error).message
            : replaceCollectionStories.error ? apiError(replaceCollectionStories.error).message : null} />
        </div>
      </Sheet>

      <Sheet
        open={organizeStoryId !== null}
        onClose={() => setOrganizeStoryId(null)}
        title="Agregar a listas"
        eyebrow="Organizar historia"
        footer={organizeStoryId !== null && collections.data?.length ? (
          <Button
            block
            loading={replaceStoryCollections.isPending}
            onClick={() => replaceStoryCollections.mutate({
              storyId: organizeStoryId,
              collectionIds: selectedCollectionIds,
            }, { onSuccess: () => setOrganizeStoryId(null) })}
          >
            Guardar
          </Button>
        ) : undefined}
      >
        {collections.isLoading ? <Spinner className="py-4" /> : collections.data?.length ? (
          <div className="space-y-2">
            {collections.data.map((collection) => (
              <label key={collection.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
                <input
                  type="checkbox"
                  checked={selectedCollectionIds.includes(collection.id)}
                  onChange={(event) => setSelectedCollectionIds((current) => event.target.checked
                    ? [...current, collection.id]
                    : current.filter((id) => id !== collection.id))}
                />
                <Folder className="size-4 text-brand" />
                <span className="text-sm font-semibold">{collection.name}</span>
              </label>
            ))}
            <ErrorBox message={replaceStoryCollections.error ? apiError(replaceStoryCollections.error).message : null} />
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted">Todavía no tienes listas. Crea una y agrega esta historia.</p>
            <Button block icon={<FolderPlus className="size-4" />} onClick={() => openCollectionEditor(undefined, organizeStoryId === null ? [] : [organizeStoryId])}>
              Crear lista
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet
        open={selected !== undefined}
        onClose={() => setViewerId(null)}
        title={selected?.caption || 'Historia'}
        eyebrow={selected ? fmtDate(selected.createdAt) : undefined}
        footer={owner && selected ? (
          <div className="space-y-2">
            <Button block variant="secondary" icon={<FolderPlus className="size-4" />} onClick={() => openStoryOrganizer(selected.id)}>
              Agregar a listas
            </Button>
            <Button block variant="danger" loading={remove.isPending} icon={<Trash2 className="size-4" />} onClick={deleteSelected}>
              Borrar historia
            </Button>
          </div>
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

