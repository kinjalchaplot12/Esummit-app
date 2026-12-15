/**
 * Which camera the scanner uses: the back camera (default) or the front (selfie) camera,
 * e.g. for a volunteer at a desk who lets people hold their phone up to the screen.
 * The last choice is remembered on the device, like the "Scanning for" choice.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type CameraFacing = 'back' | 'front';

const KEY = 'esummit_scanner_camera';

/** A saved value → the camera to use; anything unknown means the back camera. */
export function parseFacing(saved: string | null | undefined): CameraFacing {
  return saved === 'front' ? 'front' : 'back';
}

export async function loadSavedFacing(): Promise<CameraFacing> {
  return parseFacing(await AsyncStorage.getItem(KEY).catch(() => null));
}

export async function saveFacing(facing: CameraFacing): Promise<void> {
  await AsyncStorage.setItem(KEY, facing).catch(() => undefined);
}
