/**
 * Raise screen brightness to full while `active` (the big entry QR is open), so gate
 * scanners can read the QR, and put it back when it closes, the app goes to the
 * background, or the component unmounts.
 *   Android: setBrightnessAsync only overrides the current activity;
 *            restoreSystemBrightnessAsync hands control back to the system.
 *   iOS:     the change is device-wide, so we restore the value we read first.
 */

import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import * as Brightness from 'expo-brightness';

export function useMaxBrightness(active: boolean): void {
  useEffect(() => {
    if (!active || Platform.OS === 'web') return undefined;

    let previous: number | null = null;
    let raised = false;
    // Run raise/restore strictly in order so a quick close can't land before the raise.
    let queue = Promise.resolve();
    const enqueue = (fn: () => Promise<void>) => {
      queue = queue.then(fn);
    };

    const raise = async () => {
      if (raised) return;
      raised = true;
      try {
        if (previous === null) previous = await Brightness.getBrightnessAsync();
        await Brightness.setBrightnessAsync(1);
      } catch {
        // Brightness unavailable: the QR still shows, just not boosted.
      }
    };

    const restore = async () => {
      if (!raised) return;
      raised = false;
      try {
        if (Platform.OS === 'android') await Brightness.restoreSystemBrightnessAsync();
        else if (previous !== null) await Brightness.setBrightnessAsync(previous);
      } catch {
        // Nothing to do: the OS resets brightness on lock anyway.
      }
    };

    enqueue(raise);
    // iOS keeps our brightness after the app leaves the foreground; undo it there.
    const sub = AppState.addEventListener('change', (state) => {
      enqueue(state === 'active' ? raise : restore);
    });

    return () => {
      sub.remove();
      enqueue(restore);
    };
  }, [active]);
}
