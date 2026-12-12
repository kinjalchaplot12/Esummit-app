# E-Summit ’27 — App-only data: tables, permission, and how to read and change them

**For:** the app developer and the AI coding assistant (e.g. Claude) she uses
**Version:** `1.14.0` (December 11, 2026), part of the API described in [`mobile-api-v1.md`](./mobile-api-v1.md) and [`openapi-v1.yaml`](./openapi-v1.yaml)
**Also read:** [`mobile-app-guide.md`](./mobile-app-guide.md) (every screen of the app). §11 of this file lists everything that changed since 1.10.0, in case your copy of the docs is older.

---

## 0. Summary (read this first)

- Some database tables exist **only for the mobile app**: the **app-only tables**. Today there is one: **campus locations** (the places in the app's **Map** tab).
- The app **reads** them through public endpoints, e.g. `GET /api/v1/locations`.
- The app team may build **its own small admin panel** that **changes** these tables (and only these). It talks to the website's API: `/api/v1/app-admin/...`. **It never connects to the database.**
- Changing app-only data needs the **App data permission**. It is given to a person's account by an E-Summit **global admin** (website: Admin → App data access). **Even full website admins need it** to change these tables; website admin access alone is not enough, and the app developer doesn't need website admin access at all.
- Every change is recorded in the website's audit log with who did it and from where (`via: "app-admin"` or `"website"`).

---

## 1. Rules (for the developer and any AI assistant)

**The database is the live production database, shared by the E-Cell website, the E-Summit website and the app.** The testing server uses the same database. These rules protect it.

1. **Never connect to the database.** Don't ask for, store or use database URLs, passwords or AWS keys. The app and the panel use only the HTTPS API in this file.
2. **Change data only through `/api/v1/app-admin/...`**, with the `Authorization: Bearer <accessToken>` of an account that holds the App data permission.
3. **Only app-only tables (§3) can be changed from the app.** Events, users, teams, passes, speakers, sponsors and everything else are managed by the organisers on the website; the app only reads them. Don't build screens that try to change them.
4. **Use only the endpoints and fields in this file** (and `mobile-api-v1.md`). Don't guess endpoints, fields or values that aren't documented. If something is missing, ask the E-Summit team (§10); don't work around it.
5. **Never hard-code what an app-only table holds** (e.g. the list of campus places). Read it from the API, so organisers can change it without an app update.
6. **Prefer hiding to deleting.** Set `isActive: false` to hide a row from the public app; delete only when the row was a mistake, and always ask "Are you sure?" first. A delete can't be undone.
7. **Show the server's error message.** `error.message` is written for the user. Branch on `error.code`, not on the HTTP status (§8).
8. **Keep tokens safe.** Store the refresh token in secure storage (Expo `SecureStore`), never in plain storage, logs, URLs or screenshots. Never put personal data in URLs.
9. **Testing writes real data.** The testing server (`dev.esummit.ecellmnit.org.in`) uses the live database: whatever you add there shows up in the real app. Name test rows clearly (e.g. "TEST – …"), keep them hidden (`isActive: false`) and delete them when done.
10. **The panel must run inside the app** (React Native) or on a server. A web page on another website can't call the API (the browser blocks it: no CORS). If a browser panel is needed, ask the E-Summit team first.

---

## 2. Who can do what

| Who | Read app-only data | Change app-only data | Give / remove the App data permission |
| :--- | :--- | :--- | :--- |
| Anyone (no sign-in) | Only what the public endpoints return (active rows) | No | No |
| Signed-in account **with** the App data permission (e.g. the app developer) | Everything, hidden rows included (`/app-admin/...`) | **Yes** | No |
| Website admin (any role) **without** the permission | Everything, in the website admin panel | **No** | No |
| Website admin **with** the permission | Everything | Yes (website or app panel) | No |
| E-Summit **global** admin | Everything | Only if they also hold the permission | **Yes** (Admin → App data access) |

- The permission belongs to a **person's account** (the same account used to sign in to the app). It is not tied to a device.
- When it is removed, it stops working **immediately**: the next `/app-admin` call returns `403 FORBIDDEN`.
- To get it: create an account in the app or on the website, then ask the E-Summit team to give that email the App data permission.

---

## 3. The app-only tables

| Table | What it is | Public read | Panel endpoints |
| :--- | :--- | :--- | :--- |
| **Campus locations** (`CampusLocation`) | Places in the Map tab: VLTC, OAT, hostels, canteens, help desk… Tapping one opens Google Maps at its pin. | `GET /locations` (§6) | `/app-admin/locations` (§7) |

New app-only tables are added only through the process in §10.

### 3.1 Campus location fields

| Field | Type | Required | Rules |
| :--- | :--- | :--- | :--- |
| `id` | string | set by the server | Opaque; don't parse or create it |
| `name` | string | yes | 1–100 characters, trimmed. E.g. `"VLTC"` |
| `category` | string | yes | One of the categories in §3.2 (send it in capitals) |
| `description` | string or `null` | no | Up to 500 characters. E.g. `"Ground floor, next to the main gate"` |
| `latitude` | number | yes | −90 to 90. MNIT campus is about `26.86` |
| `longitude` | number | yes | −180 to 180. MNIT campus is about `75.81` |
| `imageUrl` | string or `null` | no | A full `https://` link, up to 500 characters |
| `displayOrder` | integer | no (default `0`) | 0–10000. Lower comes first |
| `isActive` | boolean | no (default `true`) | `false` = hidden from the public app, kept for admins |
| `createdAt`, `updatedAt` | ISO date string | set by the server | Only in `/app-admin` responses |

**Sort order everywhere:** `displayOrder` ascending, then `name`.

**Coordinates from Google Maps:** on a computer, right-click the place and click the numbers at the top of the menu to copy them; on a phone, long-press the place and copy the numbers from the search bar. You get e.g. `26.862974, 75.814440` (latitude first). You may send that whole text as `latitude` (a string with one comma): the server splits it into `latitude` and `longitude`.

**Campus check (do this in the panel):** MNIT Jaipur lies inside latitude 26.85–26.88 and longitude 75.80–75.83. If a point is outside, show a warning such as "This pin is far from campus. Are latitude and longitude swapped?" but still allow saving. The website's admin panel does the same.

### 3.2 Categories

| Value | Show as |
| :--- | :--- |
| `HOSTEL` | Hostel |
| `VENUE` | Venue (event venues: VLTC, OAT, auditoriums, lawns) |
| `FOOD` | Food (existing campus canteens and stalls) |
| `PARKING` | Parking |
| `HELP_DESK` | Help desk |
| `MEDICAL` | Medical |
| `WASHROOM` | Washroom |
| `ATM` | ATM |
| `GATE` | Gate |
| `OTHER` | Other |

---

## 4. Base URLs and the response format

| | |
| :--- | :--- |
| Production | `https://esummit.ecellmnit.org.in/api/v1` |
| Testing | `https://dev.esummit.ecellmnit.org.in/api/v1` (**same live database**, see rule 9) |

Every response uses the envelope from `mobile-api-v1.md` §1.1:
```json
{ "success": true, "data": { }, "meta": { "timestamp": "2026-12-11T10:00:00.000Z" } }
```
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "details": { } }, "meta": { "timestamp": "…" } }
```

---

## 5. Signing in to the panel

The panel uses **the same sign-in as the app** (`mobile-api-v1.md` §2): email + password (`POST /auth/login`), Google (`POST /auth/google`) or Apple (`POST /auth/apple`). Each returns an `accessToken` (valid 15 minutes) and a `refreshToken`.

- Send `Authorization: Bearer <accessToken>` on every `/app-admin` call.
- On `401 TOKEN_EXPIRED`: refresh once with `POST /auth/token/refresh` (only one refresh at a time), then retry the request (§2.1 and §2.5 of the API guide).
- After signing in, call **`GET /app-admin/access`** to decide what to show:

```http
GET /api/v1/app-admin/access
Authorization: Bearer <accessToken>
```
```json
{ "success": true, "data": { "canEditAppData": true }, "meta": { "timestamp": "…" } }
```
`canEditAppData: false` → show "Your account doesn't have the App data permission. Ask the E-Summit team." and no editing screens. No token → `401 UNAUTHORIZED`.

---

## 6. Reading (public): `GET /locations`

What the app's **Map tab** uses. No token needed. Full details: `mobile-api-v1.md` §6.5.

```http
GET /api/v1/locations?category=venue
```
```json
{
  "success": true,
  "data": {
    "locations": [
      { "id": "loc_vltc", "name": "VLTC", "category": "VENUE", "description": null, "latitude": 26.862974, "longitude": 75.81444, "imageUrl": null, "displayOrder": 0 }
    ]
  },
  "meta": { "timestamp": "…" }
}
```
- Only active places (`isActive: true`); `isActive`, `createdAt` and `updatedAt` are not included.
- `category` is optional and accepts any letter case. An unknown value → `400 VALIDATION_ERROR`.
- No places → `{ "locations": [] }` (show "Places coming soon").
- May be cached for up to 5 minutes. After changing a place in the panel, the public list can take up to 5 minutes to show it; the panel's own list (§7.1) is always current.
- Open a place: `https://www.google.com/maps/search/?api=1&query={latitude},{longitude}`. Directions: `https://www.google.com/maps/dir/?api=1&destination={latitude},{longitude}`. No Maps API key is needed.

---

## 7. Changing campus locations (panel): `/app-admin/locations`

All need `Authorization: Bearer <accessToken>` of an account with the App data permission. Without a token → `401 UNAUTHORIZED`; without the permission → `403 FORBIDDEN`.

### 7.1 List every place, hidden ones included — `GET /app-admin/locations`
```json
{
  "success": true,
  "data": {
    "locations": [
      { "id": "loc_vltc", "name": "VLTC", "category": "VENUE", "description": null, "latitude": 26.862974, "longitude": 75.81444, "imageUrl": null, "displayOrder": 0, "isActive": true, "createdAt": "2026-12-11T10:00:00.000Z", "updatedAt": "2026-12-11T10:00:00.000Z" }
    ]
  },
  "meta": { "timestamp": "…" }
}
```

### 7.2 Add a place — `POST /app-admin/locations`
```json
{ "name": "OAT", "category": "VENUE", "latitude": 26.8631, "longitude": 75.815, "description": "Open air theatre", "displayOrder": 1 }
```
- Required: `name`, `category`, `latitude`, `longitude`. Optional: `description`, `imageUrl`, `displayOrder` (default 0), `isActive` (default true).
- `201` → `data: { "location": { …all fields, as in 7.1… } }`.
- **Unknown fields are refused** (`VALIDATION_ERROR`, message `Unrecognized key: "lat"`), so a typo never passes silently.

### 7.3 Change a place — `PATCH /app-admin/locations/{id}`
Send **only the fields to change**:
```json
{ "isActive": false }
```
```json
{ "description": "", "latitude": "26.8632, 75.8151" }
```
- `description` or `imageUrl` as `""` or `null` clears it; a field you don't send stays as it is.
- An empty body → `400 VALIDATION_ERROR` "Send at least one field to change."
- `200` → `data: { "location": { …the updated place… } }`. Unknown `id` → `404 NOT_FOUND`.

### 7.4 Delete a place — `DELETE /app-admin/locations/{id}`
Deletes for good (ask first; prefer `PATCH { "isActive": false }`). `200` → `data: { "deleted": true }`. Unknown `id` → `404 NOT_FOUND`.

### 7.5 Suggested panel screens
1. **List:** every place with name, category label, coordinates, a "Hidden" badge when `isActive` is false, a "Far from campus?" warning (§3.1), and an "Open in Google Maps" button.
2. **Add / edit form:** the fields in §3.1, a category picker (§3.2), and one box where pasting `26.862974, 75.814440` fills both coordinates.
3. **Show in app** switch (`isActive`), and **Delete** with a confirmation.

---

## 8. Errors

| `error.code` | HTTP | What to do |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | 400 | Show `error.message`; `details.issues[].path` names the field (e.g. `latitude`; `""` = the whole body) |
| `INVALID_REQUEST` | 400 | The body isn't valid JSON: fix the request |
| `UNAUTHORIZED` | 401 | Not signed in: go to sign-in |
| `TOKEN_EXPIRED` | 401 | Refresh once (single-flight), then retry |
| `INVALID_TOKEN` | 401 | Sign in again |
| `FORBIDDEN` | 403 | The account lacks the App data permission: show the message, don't retry |
| `NOT_FOUND` | 404 | The place no longer exists: reload the list |
| `INTERNAL_SERVER_ERROR` | 500 | "Something went wrong. Try again." |

---

## 9. What the website does with the same data

Organisers see the same tables in the website admin panel (Admin → App data → Campus locations). Any admin can look; only people with the App data permission can change them there. So a place may change while the panel is open: reload the list after every save, and treat `404` as "someone else deleted it".

---

## 10. Asking for a new app-only table or field

1. Write a short request file like `website/app_docs/campus-locations-backend-request.md`: what the app needs, the fields with their rules, how the app reads it, and how the panel changes it.
2. Send it to the E-Summit team (website owner). They approve it, add the table (only additions; nothing existing is changed), and add the public and `/app-admin` endpoints with the same permission.
3. Use it only after the docs (this file, `mobile-api-v1.md`, `openapi-v1.yaml`) list it **and** it is live on the server.

Never ask for database access instead.

---

## 11. Catch-up: everything that changed since 1.10.0

If your copy of the docs is older than 1.14.0, read these sections of `mobile-api-v1.md` (and `mobile-app-guide.md`). Every change is **additive**: nothing that worked before stops working.

| Version | What's new | Where |
| :--- | :--- | :--- |
| **1.11.0** (6 Dec 2026) | **Contact form:** `GET /contact` (topics), `POST /contact` (token optional). **Influencer Summit:** an event with `feature: "INFLUENCER_SUMMIT"`; registering for it is applying as a creator (`POST /events/{slug}/register` with an `influencer` object); voting with `GET /influencers/categories`, `GET /influencers/categories/{slug}`, `POST /influencers/votes`, `DELETE /influencers/votes/{categorySlug}`; creator status `GET /users/me/influencer`. New error codes `VOTING_CLOSED`, `INFLUENCER_CANNOT_VOTE`, `INFLUENCER_DETAILS_REQUIRED`, `INFLUENCER_LOCKED`. The account-deletion preview adds `isInfluencer`, `influencerVotes`. | API §16, §17, §4.4; app guide §9A, §9B |
| **1.12.0** (7 Dec 2026) | **Past speakers:** each speaker has `isPast`; organisers can switch this year's and past speakers on or off (a switched-off group isn't returned). **Contact page team:** `GET /contact` adds `people` (empty details are `null`; don't show those lines). | API §6.1, §17.1; app guide §6 |
| **1.13.0** (11 Dec 2026) | **Round dates:** `participation.event.rounds[]` adds `opensAt` / `closesAt`; `LOCKED` rounds also carry their dates. **Never show phases** ("Phase 1") to users: show only each round's "Opens …" and "Deadline …". The `PHASE_ASSIGNED` notification no longer names the phase. | API §5.1; app guide §5.6 |
| **1.14.0** (11 Dec 2026) | **Campus locations** for the Map tab: `GET /locations`. **App-only data and the App data permission:** `GET /app-admin/access` and `/app-admin/locations` for the app team's panel (this file). | API §6.5, §7A; this file |

---

## 12. Checklist before release

- [ ] The Map tab reads `GET /locations`; nothing is hard-coded; an empty list shows "Places coming soon".
- [ ] Tapping a place opens Google Maps; Directions opens directions.
- [ ] The panel calls `GET /app-admin/access` first and hides editing when `canEditAppData` is false.
- [ ] `401 TOKEN_EXPIRED` → one refresh, then retry; `403 FORBIDDEN` → message, no retry.
- [ ] Add, edit, hide and delete work, and every error shows `error.message`.
- [ ] Delete asks for confirmation; hiding is offered first.
- [ ] Test rows created on the testing server are clearly named and removed afterwards.
- [ ] No database URL, password or AWS key anywhere in the app, the panel, logs or the repo.
