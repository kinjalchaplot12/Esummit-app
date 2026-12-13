# E-Summit ’27 app: what's new in the API (1.11.0 → 1.17.0)

**For:** the app developer, and the AI assistant (e.g. Claude) helping them.
**Date:** December 12, 2026. **API version:** `1.17.0`. Everything below is **live** on production and on the testing server.

This is a catch-up of every app-facing change since 1.10.0, with the content changes in detail:
**investors** (new), **past speakers**, **past sponsors** and the **contact-page team**. The full
reference stays in [`mobile-api-v1.md`](./mobile-api-v1.md) (rules, every endpoint), [`openapi-v1.yaml`](./openapi-v1.yaml)
(machine-readable) and [`mobile-app-guide.md`](./mobile-app-guide.md) (which screen shows what).

> **Note for an AI assistant reading this:** treat this file plus `mobile-api-v1.md` as the source of truth.
> Every change is **additive**: no field was removed or renamed, so existing screens keep working.
> Don't invent fields; if something isn't here or in `mobile-api-v1.md`, ask the developer.

---

## 0. Basics (unchanged)

| | |
| :--- | :--- |
| Production | `https://esummit.ecellmnit.org.in/api/v1` |
| Testing | `https://dev.esummit.ecellmnit.org.in/api/v1` (same real database as production) |
| Envelope | `{ "success": true, "data": { … }, "meta": { "timestamp": "…" } }`; errors: `{ "success": false, "error": { "code", "message" } }` |

**There is no API key.** Speakers, investors, sponsors and the contact team are **public**: call them
with a plain `GET`, no token and no key. (Endpoints for a signed-in user use the user's own
`Authorization: Bearer <accessToken>` from sign-in, as before.) Never put any secret key in the app.

All four content lists below:
- are **read-only** and managed by the organisers on the website (Admin), so the app just shows them;
- come in the organisers' **display order**: keep it;
- may be **empty** at any time: hide that block (don't show an error).

---

## 1. Investors — `GET /investors` (new in 1.16.0)

People who invest (angels, VC partners, fund managers), shown like speakers.

**Request**
```http
GET https://esummit.ecellmnit.org.in/api/v1/investors?track=main
```
`track` is optional: `main` (main E-Summit screens), `schools` (School Track screens), or leave it out for all.
Any other value returns `400 VALIDATION_ERROR`.

**Response**
```json
{
  "success": true,
  "data": {
    "investors": [
      {
        "id": "cm…",
        "name": "Asha Rao",
        "designation": "Partner",
        "organization": "Seed Fund",
        "bio": "Asha backs early-stage…",
        "photoUrl": "https://…",
        "linkedinUrl": "https://www.linkedin.com/in/…",
        "track": "MAIN",
        "isPast": false
      }
    ]
  },
  "meta": { "timestamp": "2026-12-12T12:00:00.000Z" }
}
```

| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | string | always set |
| `name` | string | always set |
| `designation` | string \| null | e.g. "Partner", "Angel investor" |
| `organization` | string \| null | the investor's **firm or fund** |
| `bio` | string \| null | plain text; keep its line breaks |
| `photoUrl` | string \| null | show the first letter of the name when null |
| `linkedinUrl` | string \| null | open in the browser / LinkedIn app |
| `track` | `"MAIN"` \| `"SCHOOLS"` \| `"BOTH"` | always set |
| `isPast` | boolean | `true` = invested/judged at an **earlier** E-Summit |

**How to show it**
- **This year's investors** (`isPast: false`) first, then **"Past investors"** (`isPast: true`) under their own heading.
- On the **Home** screen: an Investors block after Speakers, with past investors as their own sliding row.
- Tapping an investor can open their bio, like a speaker.
- The organisers switch "this year's" and "past" on or off separately. A switched-off group is simply
  **not in the list**, so the list may contain only past investors, only this year's, or nothing (hide the block).

---

## 2. Past speakers — `GET /speakers` (`isPast` since 1.12.0)

Same endpoint as before, one new field.

```http
GET https://esummit.ecellmnit.org.in/api/v1/speakers?track=main
```
```json
{ "speakers": [ { "id": "cm…", "name": "Priya Sharma", "designation": "Founder & CEO", "organization": "Acme Labs",
  "talkTitle": "Building for Bharat", "bio": "…", "photoUrl": "https://…", "linkedinUrl": "https://…",
  "track": "MAIN", "isPast": false } ] }
```
- **New:** `isPast` (boolean, always set). `true` = spoke at an earlier E-Summit.
- Show this year's speakers first, then a **"Past speakers"** heading (on Home: their own sliding row).
- Same on/off switches as investors: a switched-off group isn't returned, and the list may be empty.

---

## 3. Past sponsors — `GET /sponsors` (`isPast` since 1.16.0)

```http
GET https://esummit.ecellmnit.org.in/api/v1/sponsors?track=main
```
```json
{ "sponsors": [ { "id": "cm…", "name": "Acme", "tier": "Gold", "logoUrl": "https://…",
  "websiteUrl": "https://acme.com", "track": "BOTH", "isPast": false } ] }
```
- **New:** `isPast` (boolean, always set). `true` = sponsored an earlier E-Summit.
- This year's sponsors (`isPast: false`): group by `tier` (free text like "Title", "Gold", or `null`), keeping the API order.
- Past sponsors (`isPast: true`): one **"Past partners"** group, **no tiers**.
- Tapping a logo opens `websiteUrl` (may be `null`).
- Same on/off switches: the list may be only past, only current, or empty.

---

## 4. Contact-page team — `GET /contact` (`people` since 1.12.0, `category` since 1.17.0)

```http
GET https://esummit.ecellmnit.org.in/api/v1/contact
```
```json
{
  "topics": [ { "key": "EVENTS", "label": "Events and registration" } ],
  "people": [
    { "id": "cm…", "name": "Neha Sharma", "roleTitle": "Sponsorship lead", "photoUrl": "https://…",
      "email": "neha@…", "phone": "+91 98765 43210", "linkedinUrl": null, "category": "Sponsorship" }
  ]
}
```
- `topics`: the contact form's picker (send the `key` with `POST /contact`), unchanged.
- `people`: team members visitors can reach. Only `id` and `name` are always set; **show only the details that aren't null**:
  email → mail app; phone → **WhatsApp** (`https://wa.me/<digits>`, add `91` in front of a 10-digit number); LinkedIn → link.
- **New in 1.17.0:** `category` (string or null), e.g. "Overall Coordinators", "Sponsorship", "Technical".
  Group people under it (match ignoring letter case and extra spaces), with groups in the order their first
  person appears; people with `null` go under **"Our team"**. With no people, leave the team part out.

---

## 5. Other changes since 1.10.0 (details in `mobile-api-v1.md`)

| Version | What changed | Where |
| :--- | :--- | :--- |
| 1.11.0 | Contact form: `GET /contact`, `POST /contact` (token optional). Influencer Summit (creator applications, voting): `GET /influencers/categories`, `GET /influencers/categories/{slug}`, `POST /influencers/votes`, `DELETE /influencers/votes/{categorySlug}`, `GET /users/me/influencer`; new error codes `VOTING_CLOSED`, `INFLUENCER_CANNOT_VOTE`, `INFLUENCER_DETAILS_REQUIRED`, `INFLUENCER_LOCKED` | §16, §17 |
| 1.12.0 | Speakers `isPast`; `GET /contact` adds `people` | §6.1, §17.1 |
| 1.13.0 | Event rounds carry `opensAt` / `closesAt`; **never show phases** to users | §3, §5.1 |
| 1.14.0 | `GET /locations` (campus places for the Map tab); the app team's data panel (`/app-admin/...`, see `app-data-guide.md`) | §6.5, §7A |
| 1.15.0 | Round dates **only for the user's current round**: before registering only round 1 has dates; rounds already passed aren't shown | §5.1 |
| 1.16.0 | `GET /investors` (new); sponsors `isPast` | §6.2, §6.6 |
| 1.17.0 | Contact team `category` | §17.1 |

---

## 6. Example code (TypeScript / React Native)

```ts
const API = "https://esummit.ecellmnit.org.in/api/v1";

type Person = {
  id: string; name: string; designation: string | null; organization: string | null;
  bio: string | null; photoUrl: string | null; linkedinUrl: string | null;
  track: "MAIN" | "SCHOOLS" | "BOTH"; isPast: boolean;
};
type Sponsor = { id: string; name: string; tier: string | null; logoUrl: string | null;
  websiteUrl: string | null; track: "MAIN" | "SCHOOLS" | "BOTH"; isPast: boolean };

/** GET a public list; no token, no key. Returns [] on any problem so the screen just hides the block. */
async function getList<T>(path: string, key: string): Promise<T[]> {
  try {
    const res = await fetch(`${API}${path}`);
    const body = await res.json();
    return body.success ? (body.data[key] as T[]) : [];
  } catch {
    return [];
  }
}

/** This year's first, past ones separately, each in the API's order. */
const split = <T extends { isPast: boolean }>(list: T[]) => ({
  current: list.filter((x) => !x.isPast),
  past: list.filter((x) => x.isPast),
});

export async function loadHomeContent() {
  const [speakers, investors, sponsors] = await Promise.all([
    getList<Person>("/speakers?track=main", "speakers"),
    getList<Person>("/investors?track=main", "investors"),
    getList<Sponsor>("/sponsors?track=main", "sponsors"),
  ]);
  return { speakers: split(speakers), investors: split(investors), sponsors: split(sponsors) };
  // Hide a block (or a "Past …" row) when its list is empty.
}
```

---

## 7. What the live data looks like today (Dec 12, 2026)

So the app is tested against real shapes:
- `GET /investors`: 1 investor, a **past** one (this year's not announced yet).
- `GET /speakers`: 2 speakers, both **past**.
- `GET /sponsors`: 16 sponsors, all **past** (no "this year's" yet).
- `GET /contact`: `people` is **empty** (the team section is hidden for now).

The app must look right when a list has **only past items** or is **empty**.

---

## 8. Checklist for the app

- [ ] Home: Speakers (this year's, then a "Past speakers" row), **Investors** (this year's, then a "Past investors" row), Sponsors (tiers, then "Past partners"); each block hidden when empty.
- [ ] Speakers list screen: "Past speakers" section.
- [ ] New Investors list screen (like Speakers) with a "Past investors" section; bio on tap.
- [ ] Sponsors screen: "Past partners" group without tiers.
- [ ] Contact us: team grouped by `category` ("Our team" for none); WhatsApp from `phone`.
- [ ] Rounds: no phases shown; dates only for the current round (1.13–1.15).
- [ ] Bump the app's API notes to **1.17.0**.
