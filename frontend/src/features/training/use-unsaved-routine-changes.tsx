import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Sheet } from '@/components/ui';

export function useUnsavedRoutineChanges(isDirty: boolean) {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const pendingAction = useRef<(() => void) | null>(null);
  const allowExit = useRef(false);
  const restoringHistory = useRef(false);

  const guard = useCallback((action: () => void) => {
    if (!isDirty) {
      action();
      return;
    }
    pendingAction.current = action;
    setConfirmOpen(true);
  }, [isDirty]);

  const continueEditing = () => {
    pendingAction.current = null;
    setConfirmOpen(false);
  };

  const discardAndLeave = () => {
    const action = pendingAction.current;
    pendingAction.current = null;
    setConfirmOpen(false);
    allowExit.current = true;
    action?.();
  };

  useEffect(() => {
    if (!isDirty) return;
    const guardedUrl = window.location.href;
    window.history.pushState({ ...(window.history.state ?? {}), __routineEditorGuard: true }, '', guardedUrl);

    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const onPopState = () => {
      if (allowExit.current || restoringHistory.current) {
        restoringHistory.current = false;
        return;
      }
      guard(() => {
        allowExit.current = true;
        if (window.history.length > 2) navigate(-2);
        else navigate('/train');
      });
      restoringHistory.current = true;
      window.history.forward();
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href]');
      if (!link || link.target || link.hasAttribute('download')) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.href === guardedUrl) return;
      event.preventDefault();
      event.stopPropagation();
      guard(() => navigate(`${destination.pathname}${destination.search}${destination.hash}`));
    };

    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('popstate', onPopState);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('click', onClick, true);
      if (!allowExit.current && window.history.state?.__routineEditorGuard) window.history.back();
    };
  }, [guard, isDirty, navigate]);

  return { confirmOpen, guard, continueEditing, discardAndLeave };
}

export function UnsavedRoutineChangesSheet({
  open,
  onContinue,
  onDiscard,
}: {
  open: boolean;
  onContinue: () => void;
  onDiscard: () => void;
}) {
  return (
    <Sheet open={open} onClose={onContinue} title="Tienes cambios sin guardar">
      <p className="text-sm text-muted">Si sales ahora, perderás los cambios de esta rutina.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onContinue}>Continuar editando</Button>
        <Button variant="danger" onClick={onDiscard}>Descartar cambios</Button>
      </div>
    </Sheet>
  );
}
