import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNotifications } from '@/api/hooks';
import { api, apiError } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { Button, cx, ErrorBox, IconButton, Sheet, Spinner } from './ui';

export function NotificationsButton() {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useNotifications();
  const qc = useQueryClient();
  const readAll = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['home'] });
    },
  });
  const clear = useMutation({
    mutationFn: () => api.delete('/notifications'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['home'] });
    },
  });

  return (
    <>
      <IconButton aria-label="Notificaciones" badge={data?.unread} onClick={() => setOpen(true)}>
        <Bell className="size-5" />
      </IconButton>
      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          if (data?.unread) readAll.mutate();
        }}
        title="Notificaciones"
        eyebrow="Tu actividad"
      >
        {isLoading ? (
          <Spinner />
        ) : !data?.items.length ? (
          <div className="flex flex-col items-center gap-2 py-10 text-muted">
            <BellOff className="size-6" />
            Todo tranquilo por aquí.
          </div>
        ) : (
          <ul className="divide-y divide-divider">
            {data.items.map((n) => (
              <li key={n.id} className="flex gap-3 py-3">
                <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand')} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold">{n.title}</span>
                    <span className="shrink-0 text-xs text-subtle">{timeAgo(n.createdAt)}</span>
                  </div>
                  {n.body ? <p className="mt-0.5 text-sm text-muted">{n.body}</p> : null}
                  {n.actionUrl ? (
                    <a
                      className="mt-2 inline-flex items-center gap-2 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white"
                      href={n.actionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img src="/logo.svg" alt="" className="size-4 object-contain" />
                      Abrir WhatsApp
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
        {data?.unread ? (
          <Button variant="secondary" size="md" block className="mt-4" loading={readAll.isPending} onClick={() => readAll.mutate()}>
            Marcar todo como leído
          </Button>
        ) : null}
        <ErrorBox message={clear.error ? apiError(clear.error).message : null} />
        {data?.items.length ? (
          <Button
            variant="danger"
            size="md"
            block
            className="mt-2"
            loading={clear.isPending}
            icon={<Trash2 className="size-4" />}
            onClick={() => {
              if (window.confirm('¿Eliminar todas tus notificaciones? Esta acción no se puede deshacer.')) clear.mutate();
            }}
          >
            Limpiar notificaciones
          </Button>
        ) : null}
      </Sheet>
    </>
  );
}
