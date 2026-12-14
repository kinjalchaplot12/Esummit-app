/**
 * Picking and uploading a PPT / PPTX / PDF (mobile-api-v1.md §5.3), the same three steps
 * as the website:
 *   1. POST /events/{slug}/submission/init   → a one-time Google Drive upload URL
 *   2. PUT the file straight from the phone to that URL (no Authorization header; the
 *      URL is the credential, so it's never logged)
 *   3. POST /events/{slug}/submission/complete → the new version number
 * Step 3 is called even when step 2 reports a network error (the file may have arrived),
 * and it's safe to retry: the same upload never makes two versions.
 *
 * Expo Go can't upload: the picker copies the file into Expo Go's own cache, which this
 * project isn't allowed to read there ("isn't readable"). Installed builds work. So in
 * Expo Go we say so before picking, instead of failing after.
 *
 * The picker and file modules are loaded only when used, so a build without them can
 * still open the event page (it says to update the app instead of crashing).
 */

import Constants, { ExecutionEnvironment } from 'expo-constants';
import { api } from '../../api/client';
import { isNetworkError } from '../../api/http';
import { AppApiError } from '../../lib/errors';
import { checkFile, FILE_MIME_TYPES } from './submissionModel';

export interface PickedFile {
  uri: string;
  name: string;
  size: number;
}

export class UploadProblem extends Error {}

const UPDATE_APP = 'Uploading needs the latest version of the app. Please update it and try again.';

/**
 * The error's own text, for messages and the dev log. Web addresses are removed: the
 * Google upload URL is a one-time credential and must never be shown or logged (§5.3).
 */
const detail = (err: unknown) =>
  (err instanceof Error && err.message ? err.message : String(err)).replace(/https?:\/\/\S+/gi, '[link]');

/** Opens the phone's file picker. Null when the user cancels. Throws UploadProblem with a message to show. */
export async function pickSubmissionFile(maxBytes: number): Promise<PickedFile | null> {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    throw new UploadProblem(
      "Uploading can't be tested in Expo Go: it can't read the file you pick. Use the installed E-Summit app.",
    );
  }
  let DocumentPicker: typeof import('expo-document-picker');
  let FileSystem: typeof import('expo-file-system/legacy');
  try {
    DocumentPicker = await import('expo-document-picker');
    FileSystem = await import('expo-file-system/legacy');
  } catch (err) {
    // Only here is "update the app" right: this app version has no file picker.
    console.warn('[upload] file picker not available:', detail(err));
    throw new UploadProblem(UPDATE_APP);
  }

  let result: Awaited<ReturnType<typeof DocumentPicker.getDocumentAsync>>;
  try {
    result = await DocumentPicker.getDocumentAsync({
      type: FILE_MIME_TYPES,
      copyToCacheDirectory: true,
      multiple: false,
      base64: false,
    });
  } catch (err) {
    // The picker exists but failed to open: show the real reason, not "update the app".
    console.warn('[upload] file picker failed:', detail(err));
    throw new UploadProblem(`Couldn't open the file picker: ${detail(err)}`);
  }
  if (result.canceled || !result.assets?.[0]) return null;

  const asset = result.assets[0];
  let size = asset.size ?? null;
  if (size == null) {
    const info = await FileSystem.getInfoAsync(asset.uri).catch(() => null);
    size = info && info.exists ? info.size : null;
  }
  const problem = checkFile(asset.name, size, maxBytes);
  if (problem) throw new UploadProblem(problem);
  if (size == null) throw new UploadProblem("Couldn't read this file. Choose another one.");
  return { uri: asset.uri, name: asset.name, size };
}

/** Uploads the picked file. `onProgress` gets 0–1. Resolves with the new version number. */
export async function uploadSubmission(
  slug: string,
  file: PickedFile,
  onProgress: (fraction: number) => void,
): Promise<number> {
  let FileSystem: typeof import('expo-file-system/legacy');
  try {
    FileSystem = await import('expo-file-system/legacy');
  } catch (err) {
    console.warn('[upload] file system not available:', detail(err));
    throw new UploadProblem(UPDATE_APP);
  }

  // 1. Upload URL (errors here carry the server's message: closed, not leader, …).
  const init = await api.initSubmission(slug, file.name, file.size);

  // 2. The bytes, straight to Google Drive.
  let googleRefused: number | null = null;
  // Why step 2 failed, if it did; shown if step 3 then finds no file.
  let sendError: string | null = null;
  try {
    const task = FileSystem.createUploadTask(
      init.uploadUrl,
      file.uri,
      {
        httpMethod: 'PUT',
        headers: { 'Content-Type': init.mimeType },
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      },
      ({ totalBytesSent, totalBytesExpectedToSend }) => {
        if (totalBytesExpectedToSend > 0) onProgress(Math.min(1, totalBytesSent / totalBytesExpectedToSend));
      },
    );
    const res = await task.uploadAsync();
    if (!res) sendError = 'no answer from Google Drive';
    else if (res.status !== 200 && res.status !== 201) googleRefused = res.status;
  } catch (err) {
    // Network trouble: the file may still have arrived, so confirm anyway (§5.3).
    sendError = detail(err);
    console.warn('[upload] sending the file failed:', sendError);
  }
  if (googleRefused !== null) {
    console.warn('[upload] Google Drive answered HTTP', googleRefused);
    throw new UploadProblem(`The upload didn't go through (Google Drive answered ${googleRefused}). Please try again.`);
  }
  onProgress(1);

  // 3. Confirm. Retry a couple of times if the connection drops; it never makes two versions.
  for (let attempt = 0; ; attempt++) {
    try {
      return (await api.completeSubmission(slug, init.uploadToken)).version;
    } catch (err) {
      if (err instanceof AppApiError && err.code === 'UPLOAD_NOT_FOUND') {
        throw new UploadProblem(
          sendError
            ? `The upload didn't finish: ${sendError}`
            : "The upload didn't finish. Please try again.",
        );
      }
      if (isNetworkError(err) && attempt < 2) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
}
