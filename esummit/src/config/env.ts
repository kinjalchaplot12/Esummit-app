// Environment configuration — the ONE place to change API settings.
// EXPO_PUBLIC_* values are inlined into the app bundle, so they are PUBLIC.
// NEVER put secrets, DB URLs, or keys here.

/** Mobile API v1 servers (mobile-api-v1.md §1). Both use the SAME real database. */
export const API_SERVERS = {
  production: 'https://esummit.ecellmnit.org.in/api/v1',
  testing: 'https://dev.esummit.ecellmnit.org.in/api/v1',
} as const;

/** A Google client ID, or '' when missing or still the placeholder from eas.json. */
function clientId(value: string | undefined): string {
  const v = (value ?? '').trim();
  return v && !v.includes('REPLACE_WITH') ? v : '';
}

const ENV = {
  // ─── API ──────────────────────────────────────────────────────────────
  /**
   * Base URL for Mobile API v1. Set EXPO_PUBLIC_API_URL to switch servers
   * (e.g. the testing server, or http://<LAN-IP>:3000/api/v1 for a local
   * copy of the website). Defaults to production.
   */
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL || API_SERVERS.production,

  /**
   * true = every API call is answered by src/mocks (no network, no real data).
   * Use this while building screens; the testing server writes to the real DB.
   */
  USE_MOCK_API: process.env.EXPO_PUBLIC_USE_MOCK_API === 'true',

  // ─── App identity ─────────────────────────────────────────────────────
  /** Semver string sent in X-App-Version on every request. */
  APP_VERSION: '1.0.0',

  // ─── Google Sign-In — client IDs are PUBLIC by design ─────────────────
  /** E-Summit's web OAuth client ID (ask the organisers, §2.3). Empty = Google sign-in disabled. */
  // A value still holding the eas.json placeholder ("REPLACE_WITH_…") counts as not set.
  GOOGLE_WEB_CLIENT_ID: clientId(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID),
  GOOGLE_IOS_CLIENT_ID: clientId(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID),

  // ─── Website ──────────────────────────────────────────────────────────
  /** Fixed links (mobile-app-guide.md §11). */
  WEBSITE_URL: 'https://esummit.ecellmnit.org.in',
  PRIVACY_URL: 'https://esummit.ecellmnit.org.in/privacy',
  TERMS_URL: 'https://esummit.ecellmnit.org.in/terms',

  // ─── Crash reporting ──────────────────────────────────────────────────
  /** Sentry DSN (public). Replace the placeholder with the real DSN. */
  SENTRY_DSN: 'PLACEHOLDER_SENTRY_DSN',

  // ─── Universal links ──────────────────────────────────────────────────
  UNIVERSAL_LINK_DOMAIN: 'esummit.ecellmnit.org.in',
} as const;

export default ENV;
