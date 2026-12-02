import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const AUTH_PREFERENCES_KEY = 'berserkgym-auth-session';

let pendingWrite = Promise.resolve();

export async function persistNativeAuthSession(serialized: string | null): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  pendingWrite = pendingWrite.catch(() => undefined).then(async () => {
    if (!serialized) {
      await Preferences.remove({ key: AUTH_PREFERENCES_KEY });
      return;
    }

    const parsed = JSON.parse(serialized) as { state?: { rememberMe?: boolean; refreshToken?: string | null } };
    if (parsed.state?.rememberMe === true && parsed.state.refreshToken) {
      await Preferences.set({ key: AUTH_PREFERENCES_KEY, value: serialized });
    } else {
      await Preferences.remove({ key: AUTH_PREFERENCES_KEY });
    }
  });
  await pendingWrite;
}

export async function readNativeAuthSession(): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return null;
  const { value } = await Preferences.get({ key: AUTH_PREFERENCES_KEY });
  return value;
}
