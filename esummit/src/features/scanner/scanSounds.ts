/**
 * Scan sounds, so volunteers know the result without looking at the screen:
 *   allowed      a bright rising "ding-ding" (assets/sounds/scan-allowed.wav)
 *   not allowed  a low, harsh double buzz     (assets/sounds/scan-denied.wav)
 * Both play at full player volume, also when the phone is on silent; the phone's media
 * volume still sets how loud they are. Other apps' audio is lowered while they play.
 * If audio isn't available (old build without expo-audio), the scanner just stays quiet.
 */

import { useCallback, useEffect } from 'react';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';

const ALLOWED = require('../../../assets/sounds/scan-allowed.wav');
const DENIED = require('../../../assets/sounds/scan-denied.wav');

export function useScanSounds(): (allowed: boolean) => void {
  const allowedPlayer = useAudioPlayer(ALLOWED);
  const deniedPlayer = useAudioPlayer(DENIED);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(() => undefined);
  }, []);

  return useCallback(
    (allowed: boolean) => {
      const player = allowed ? allowedPlayer : deniedPlayer;
      try {
        player.volume = 1;
        player.seekTo(0).catch(() => undefined); // from the start, even if it played a moment ago
        player.play();
      } catch {
        // No audio on this device: the vibration and the result card still show it.
      }
    },
    [allowedPlayer, deniedPlayer],
  );
}
