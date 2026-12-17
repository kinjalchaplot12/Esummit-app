/**
 * Sign in with Apple (mobile-app-guide.md §3.9, mobile-api-v1.md §2.12). iPhone only for now
 * (expo-apple-authentication); Android waits for the organisers' Services ID and redirect URI.
 *
 *   A random nonce per sign-in: Apple gets its SHA-256, the server gets the raw value.
 *   Asks for the name and email; Apple shares the name only on the very first sign-in, so
 *   it's sent whenever Apple gives it.
 *   SERVICE_UNAVAILABLE from the server = Apple isn't switched on yet: the button hides for
 *   the rest of this launch.
 *   `appleAuthorizationCode()`: a fresh code for deleting an Apple-linked account (§4.4).
 */

import { Platform } from 'react-native';
import { AppApiError } from '../../lib/errors';

let switchedOff = false;
export const appleTurnedOff = () => switchedOff;
export const markAppleTurnedOff = () => {
  switchedOff = true;
};

type AppleModule = typeof import('expo-apple-authentication');

function load(): AppleModule | null {
  if (Platform.OS !== 'ios') return null;
  try {
    return require('expo-apple-authentication') as AppleModule;
  } catch {
    return null; // a build without the module
  }
}

/** True when the Apple button can be shown on this phone. */
export async function appleAvailable(): Promise<boolean> {
  if (switchedOff) return false;
  const mod = load();
  if (!mod) return false;
  return mod.isAvailableAsync().catch(() => false);
}

const cancelled = () => new AppApiError(0, 'CANCELLED', 'Sign in with Apple was cancelled.');

function isCancel(err: unknown): boolean {
  return (err as { code?: string } | null)?.code === 'ERR_REQUEST_CANCELED';
}

/** Runs Apple's sheet. Returns what POST /auth/apple needs. */
export async function getAppleCredential(): Promise<{
  identityToken: string;
  nonce: string;
  firstName?: string;
  lastName?: string;
}> {
  const mod = load();
  if (!mod) throw new AppApiError(0, 'APPLE_NOT_AVAILABLE', "Sign in with Apple isn't available on this phone.");
  const Crypto = await import('expo-crypto');
  const nonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  let cred;
  try {
    cred = await mod.signInAsync({
      requestedScopes: [mod.AppleAuthenticationScope.FULL_NAME, mod.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    });
  } catch (err) {
    if (isCancel(err)) throw cancelled();
    throw new AppApiError(0, 'APPLE_FAILED', 'Sign in with Apple failed. Please try again.');
  }
  if (!cred.identityToken) throw new AppApiError(0, 'APPLE_FAILED', 'Apple didn\u2019t send a sign-in token. Please try again.');
  const firstName = cred.fullName?.givenName?.trim().slice(0, 50) || undefined;
  const lastName = cred.fullName?.familyName?.trim().slice(0, 50) || undefined;
  return { identityToken: cred.identityToken, nonce, ...(firstName ? { firstName } : {}), ...(lastName ? { lastName } : {}) };
}

/** A fresh authorization code, for deleting an Apple-linked account (§4.4). */
export async function appleAuthorizationCode(): Promise<string> {
  const mod = load();
  if (!mod) throw new AppApiError(0, 'APPLE_NOT_AVAILABLE', "Sign in with Apple isn't available on this phone.");
  try {
    const cred = await mod.signInAsync({ requestedScopes: [] });
    if (!cred.authorizationCode) throw new Error('no code');
    return cred.authorizationCode;
  } catch (err) {
    if (isCancel(err)) throw cancelled();
    throw new AppApiError(0, 'APPLE_FAILED', 'Could not confirm with Apple. Please try again.');
  }
}
