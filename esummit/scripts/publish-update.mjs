/**
 * Publishes an over-the-air update (EAS Update) to one channel, with the right server.
 *
 *   npm run update:preview -- "Fixed the scanner count"
 *   npm run update:production -- "Fixed the scanner count"
 *
 * Why a script: `eas update` bakes EXPO_PUBLIC_* values into the update, and the local .env
 * points at the testing server (and may turn on mock data). Values set here win over .env,
 * so a production update always talks to the production API with mock data off.
 * Only EXPO_PUBLIC_* (public) values are set here; never put secrets in the app.
 */

import { spawnSync } from 'node:child_process';

const SERVERS = {
  preview: 'https://dev.esummit.ecellmnit.org.in/api/v1',
  production: 'https://esummit.ecellmnit.org.in/api/v1',
};

const [channel, ...words] = process.argv.slice(2);
// Characters the Windows shell treats specially are dropped, so the message stays one argument.
const message = words.join(' ').replace(/["%^&|<>!`]/g, '').replace(/\s+/g, ' ').trim();

if (!SERVERS[channel]) {
  console.error('Usage: node scripts/publish-update.mjs <preview|production> "What changed"');
  process.exit(1);
}
if (!message) {
  console.error('Add a short message saying what changed, e.g. npm run update:production -- "Fixed the scanner count"');
  process.exit(1);
}

const env = {
  ...process.env,
  EXPO_PUBLIC_API_URL: SERVERS[channel],
  EXPO_PUBLIC_USE_MOCK_API: 'false',
};

console.log(`Publishing to "${channel}" (API: ${SERVERS[channel]})…`);
// On Windows npx is a .cmd file, which has to run through the shell; quote the message so a
// message with spaces ("Google sign-in") stays one argument there.
const win = process.platform === 'win32';
// --clear-cache: Metro keeps compiled files and doesn't notice a changed EXPO_PUBLIC_* value,
// so without it an update can ship old values (an empty Google client ID, or the wrong server).
const args = [
  'eas-cli',
  'update',
  '--channel',
  channel,
  '--message',
  win ? `"${message}"` : message,
  '--clear-cache',
  // EAS environment = the channel's name (preview → preview, production → production), so
  // eas doesn't stop to ask. No variables are stored on EAS; the values come from .env and above.
  '--environment',
  channel,
];
const result = spawnSync('npx', args, { stdio: 'inherit', env, shell: win });
process.exit(result.status ?? 1);
