/**
 * Over-the-air updates (EAS Update). Mounted once in app/_layout.tsx.
 *
 *   - Checks for an update when the app opens and when it comes back to the foreground,
 *     and downloads it in the background.
 *   - The update starts the next time the app opens from scratch, or when the app comes
 *     back after 10+ minutes away (updatePolicy.ts). It never restarts while in use.
 *   - Does nothing in Expo Go and in development (updates are off there).
 * Errors (offline, server down) are ignored: the app keeps the version it has.
 */

import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';
import { shouldApplyOnResume } from './updatePolicy';

export function useOtaUpdates(): void {
  const ready = useRef(false);
  const busy = useRef(false);
  const backgroundSince = useRef<number | null>(null);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;

    const check = async () => {
      if (busy.current || ready.current) return;
      busy.current = true;
      try {
        const { isAvailable } = await Updates.checkForUpdateAsync();
        if (isAvailable) {
          const { isNew } = await Updates.fetchUpdateAsync();
          if (isNew) ready.current = true;
        }
      } catch {
        // Offline or the update server is down: keep the current version.
      } finally {
        busy.current = false;
      }
    };

    void check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        backgroundSince.current = Date.now();
        return;
      }
      if (state !== 'active') return;
      if (shouldApplyOnResume(ready.current, backgroundSince.current, Date.now())) {
        void Updates.reloadAsync().catch(() => undefined);
        return;
      }
      backgroundSince.current = null;
      void check();
    });
    return () => sub.remove();
  }, []);
}
