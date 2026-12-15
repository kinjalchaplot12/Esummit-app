# E-Summit '27 app update: independent content visibility (API 1.25.0)

**For:** the mobile app developer and any coding assistant helping with the app.
**Date:** December 15, 2026. **API version:** `1.25.0` (pending deployment).

## What changed

Organisers can now choose current and past speakers, sponsors, and investors separately for the **website** and the **mobile app**. The app's visibility choices are independent: for example, past speakers can be enabled on the website while current speakers are enabled in the app.

## What the app should do

No app-side settings screen or new request is needed. Keep calling the existing public endpoints:

- `GET /speakers`
- `GET /sponsors`
- `GET /investors`

Continue rendering the groups present in each response, using `isPast` to identify past entries. A group switched off for the app is omitted by the API. If both groups are off, the corresponding array is empty; hide that content block when it has no entries. This behavior also applies when using `?track=main` or `?track=schools`.

Request parameters, response envelopes, and content fields are unchanged. The app does not need to know or read the website visibility settings.

## Reference files

- [`mobile-api-v1.md`](./mobile-api-v1.md) §6 — endpoint contract and visibility behavior.
- [`mobile-app-guide.md`](./mobile-app-guide.md) §6 — content screen display guidance.
- [`openapi-v1.yaml`](./openapi-v1.yaml) — machine-readable API specification.

**Release note:** this behavior takes effect when API 1.25.0 is deployed to the testing server. Until then, endpoints may still follow the existing shared visibility settings.
