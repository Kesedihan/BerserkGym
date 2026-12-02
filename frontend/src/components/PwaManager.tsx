import { useIsMutating, useQueryClient } from '@tanstack/react-query';
import { Download, RefreshCw, Share, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui';
import { canApplyPwaUpdate, hasUnsavedFormChanges, type FormControlSnapshot } from '@/lib/pwa-update';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const INSTALL_DISMISSED_KEY = 'berserkgym-install-prompt-dismissed';

function isInstalled(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
}

type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function isFormControl(target: EventTarget | null): target is FormControl {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

function snapshotControl(control: FormControl): FormControlSnapshot {
  if (control instanceof HTMLSelectElement) {
    return {
      type: 'select',
      value: Array.from(control.selectedOptions, (option) => option.value).join('\u0000'),
      defaultValue: Array.from(control.options)
        .filter((option) => option.defaultSelected)
        .map((option) => option.value)
        .join('\u0000'),
      disabled: control.disabled,
    };
  }
  if (control instanceof HTMLTextAreaElement) {
    return { type: 'textarea', value: control.value, defaultValue: control.defaultValue, disabled: control.disabled };
  }
  return {
    type: control.type,
    value: control.value,
    defaultValue: control.defaultValue,
    disabled: control.disabled,
    checked: control.checked,
    defaultChecked: control.defaultChecked,
  };
}

function hasChanged(current: FormControlSnapshot, initial: FormControlSnapshot): boolean {
  return hasUnsavedFormChanges([
    {
      ...current,
      defaultValue: initial.value,
      defaultChecked: initial.checked,
    },
  ]);
}

function changeScope(target: Element): HTMLElement {
  return target.closest<HTMLElement>('form, .card, main') ?? document.body;
}

export function PwaManager() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisterError: (error) => console.error('No se pudo registrar el service worker de BerserkGym.', error),
  });
  const activeMutations = useIsMutating();
  const queryClient = useQueryClient();
  const location = useLocation();
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isInstalled);
  const [installDismissed, setInstallDismissed] = useState(
    () => localStorage.getItem(INSTALL_DISMISSED_KEY) === 'true',
  );
  const [showInstructions, setShowInstructions] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const applyingUpdate = useRef(false);
  const reloadedForUpdate = useRef(false);
  const initialValues = useRef(new WeakMap<FormControl, FormControlSnapshot>());
  const dirtyByScope = useRef(new Map<HTMLElement, Set<HTMLElement>>());
  const lastMutationScope = useRef<HTMLElement | null>(null);
  const lastMutationScopeAt = useRef(0);
  const mutationScopes = useRef(new WeakMap<object, HTMLElement>());

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      if (localStorage.getItem(INSTALL_DISMISSED_KEY) !== 'true') {
        setInstallPrompt(event as InstallPromptEvent);
      }
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    const updateDirtyState = () => setHasUnsavedChanges(Array.from(dirtyByScope.current.values()).some((controls) => controls.size > 0));
    const handleFocus = (event: Event) => {
      if (!isFormControl(event.target) || event.target.closest('[data-pwa-ignore]')) return;
      if (!initialValues.current.has(event.target)) {
        initialValues.current.set(event.target, snapshotControl(event.target));
      }
    };
    const handleFormChange = (event: Event) => {
      if (!isFormControl(event.target) || event.target.closest('[data-pwa-ignore]')) return;
      if (event.target instanceof HTMLInputElement && event.target.type === 'search') return;
      const current = snapshotControl(event.target);
      const initial = initialValues.current.get(event.target) ?? current;
      const scope = changeScope(event.target);
      const dirtyControls = dirtyByScope.current.get(scope) ?? new Set<HTMLElement>();
      if (hasChanged(current, initial)) {
        dirtyControls.add(event.target);
        dirtyByScope.current.set(scope, dirtyControls);
      } else {
        dirtyControls.delete(event.target);
        if (dirtyControls.size === 0) dirtyByScope.current.delete(scope);
      }
      updateDirtyState();
    };
    const handleAction = (event: Event) => {
      if (!(event.target instanceof Element) || event.target.closest('[data-pwa-manager]')) return;
      const button = event.target.closest('button');
      if (!button) return;
      if (button.matches('[role="switch"]')) {
        const scope = changeScope(button);
        const dirtyControls = dirtyByScope.current.get(scope) ?? new Set<HTMLElement>();
        dirtyControls.add(button);
        dirtyByScope.current.set(scope, dirtyControls);
        updateDirtyState();
      }
      lastMutationScope.current = changeScope(button);
      lastMutationScopeAt.current = Date.now();
    };
    const handleSubmit = (event: Event) => {
      if (event.target instanceof HTMLFormElement) {
        lastMutationScope.current = event.target;
        lastMutationScopeAt.current = Date.now();
      }
    };

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    document.addEventListener('focusin', handleFocus, true);
    document.addEventListener('input', handleFormChange, true);
    document.addEventListener('change', handleFormChange, true);
    document.addEventListener('click', handleAction, true);
    document.addEventListener('submit', handleSubmit, true);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
      document.removeEventListener('focusin', handleFocus, true);
      document.removeEventListener('input', handleFormChange, true);
      document.removeEventListener('change', handleFormChange, true);
      document.removeEventListener('click', handleAction, true);
      document.removeEventListener('submit', handleSubmit, true);
    };
  }, []);

  useEffect(() => {
    const mutationCache = queryClient.getMutationCache();
    return mutationCache.subscribe((event) => {
      if (event.type === 'added') {
        const scope = lastMutationScope.current;
        if (scope && Date.now() - lastMutationScopeAt.current < 5000) {
          mutationScopes.current.set(event.mutation, scope);
          lastMutationScope.current = null;
        }
        return;
      }
      if (event.type !== 'updated' || event.action.type !== 'success') return;
      const scope = mutationScopes.current.get(event.mutation);
      if (!scope) return;
      if (
        mutationCache.getAll().some(
          (mutation) => mutation !== event.mutation && mutation.state.status === 'pending' && mutationScopes.current.get(mutation) === scope,
        )
      ) return;
      window.setTimeout(() => {
        for (const control of scope.querySelectorAll<FormControl>('input, textarea, select')) {
          initialValues.current.set(control, snapshotControl(control));
        }
        dirtyByScope.current.delete(scope);
        setHasUnsavedChanges(Array.from(dirtyByScope.current.values()).some((controls) => controls.size > 0));
      }, 0);
    });
  }, [queryClient]);

  useEffect(() => {
    dirtyByScope.current.clear();
    initialValues.current = new WeakMap<FormControl, FormControlSnapshot>();
    lastMutationScope.current = null;
    mutationScopes.current = new WeakMap<object, HTMLElement>();
    setHasUnsavedChanges(false);
  }, [location.key]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let checking = false;
    const checkForUpdate = () => {
      if (!navigator.onLine || document.visibilityState !== 'visible' || checking) return;
      checking = true;
      void navigator.serviceWorker.getRegistration('/')
        .then((registration) => registration?.update())
        .catch((error: unknown) => console.warn('No se pudo comprobar si hay una actualización de BerserkGym.', error))
        .finally(() => { checking = false; });
    };
    const intervalId = window.setInterval(checkForUpdate, 5 * 60 * 1000);
    window.addEventListener('focus', checkForUpdate);
    document.addEventListener('visibilitychange', checkForUpdate);
    checkForUpdate();
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkForUpdate);
      document.removeEventListener('visibilitychange', checkForUpdate);
    };
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const reloadAfterControllerChange = () => {
      if (!applyingUpdate.current || reloadedForUpdate.current) return;
      reloadedForUpdate.current = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', reloadAfterControllerChange);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', reloadAfterControllerChange);
  }, []);

  const install = async () => {
    if (!installPrompt) {
      setShowInstructions(true);
      return;
    }
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === 'dismissed') {
        localStorage.setItem(INSTALL_DISMISSED_KEY, 'true');
        setInstallDismissed(true);
      }
    } catch (error) {
      console.error('No se pudo iniciar la instalación de BerserkGym.', error);
      setInstallPrompt(null);
      setShowInstructions(true);
    }
  };

  const dismissInstall = () => {
    localStorage.setItem(INSTALL_DISMISSED_KEY, 'true');
    setInstallDismissed(true);
  };

  const update = async () => {
    if (!canApplyPwaUpdate(activeMutations, hasUnsavedChanges)) return;
    setUpdating(true);
    setUpdateError(null);
    applyingUpdate.current = true;
    reloadedForUpdate.current = false;
    try {
      await updateServiceWorker(false);
    } catch (error) {
      console.error('No se pudo aplicar la actualización de BerserkGym.', error);
      setUpdateError('No fue posible actualizar. Inténtalo de nuevo cuando termines de guardar.');
      applyingUpdate.current = false;
      setUpdating(false);
    }
  };

  const blocked = !canApplyPwaUpdate(activeMutations, hasUnsavedChanges);

  return (
    <aside data-pwa-manager className="fixed inset-x-3 bottom-24 z-50 mx-auto flex max-w-md flex-col gap-2 lg:bottom-4">
      {!installed && !installDismissed && (
        <div className="card flex items-center gap-3 p-3 shadow-xl" role="region" aria-label="Instalar BerserkGym">
          <Download className="size-5 shrink-0 text-brand" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{isIos() ? 'Instala BerserkGym en tu iPhone o iPad' : 'Instala BerserkGym'}</p>
            <p className="text-xs text-muted">
              {isIos()
                ? 'En Safari, toca Compartir y elige “Añadir a pantalla de inicio” para instalar BerserkGym.'
                : 'Ábrela como una app, con acceso directo y sin la barra del navegador.'}
            </p>
            {isIos() && (
              <ol className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                <li className="inline-flex items-center gap-1 rounded-lg bg-surface-2 px-2 py-1">
                  <span>1.</span><Share className="size-3.5" /> Compartir
                </li>
                <li className="rounded-lg bg-surface-2 px-2 py-1">2. “Añadir a pantalla de inicio”</li>
              </ol>
            )}
            {showInstructions && (
              !isIos() && <p className="mt-2 text-xs text-muted">En el menú del navegador, elige “Instalar aplicación” o “Añadir a pantalla principal”.</p>
            )}
          </div>
          <Button size="md" variant="primary" className="shrink-0" onClick={install}>{isIos() ? 'Cómo instalar' : 'Instalar'}</Button>
          <button
            type="button"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink"
            aria-label="Cerrar aviso de instalación"
            onClick={dismissInstall}
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {needRefresh && (
        <div className="card p-3 shadow-xl" role="status" aria-live="polite">
          <div className="flex items-start gap-3">
            <RefreshCw className="mt-0.5 size-5 shrink-0 text-brand" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Hay una nueva versión de BerserkGym.</p>
              <p className="mt-1 text-xs text-muted">
                {activeMutations > 0
                  ? 'La actualización esperará a que termine la operación en curso.'
                  : hasUnsavedChanges
                    ? 'Guarda o descarta los cambios del formulario para actualizar sin perderlos.'
                    : 'Puedes actualizar ahora; la página se recargará de forma controlada.'}
              </p>
              {updateError && <p className="mt-2 text-xs text-danger">{updateError}</p>}
              <Button
                size="sm"
                className="mt-3"
                disabled={blocked || updating}
                loading={updating}
                onClick={update}
                icon={<RefreshCw className="size-4" />}
              >
                Actualizar y recargar
              </Button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
