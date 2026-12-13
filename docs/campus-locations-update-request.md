# Request: campus place details, and a few new optional columns

**From:** E-Summit mobile app team
**To:** E-Summit website / backend developer
**Date:** December 13, 2026
**Applies to:** the existing `CampusLocation` table (live since API `1.14.0`)
**Target API version for Part B:** `1.18.0` (additive only)

> **App team: edit this file before sending.** Change any text in the tables in §2 and §3 (descriptions, names, order, new places), and delete any row or column you don't want. Everything in *italics* is a suggestion.

---

## 0. Summary (read this first)

The app's Map tab (now titled **Campus**) lists the places in `CampusLocation`. Each row shows the place's name and, under it, its `description`. Right now **every place has an empty description and no photo**, so the list shows only names.

There are two parts. They don't depend on each other.

| Part | What | Schema change? | Urgency |
|---|---|---|---|
| **A** | Fill in descriptions, fix names and order, and add the missing places (§2, §3) | **No.** Data only | **Now, before the summit** |
| **B** | Add 3 optional columns to `CampusLocation` and return them from the API (§4) | Yes, additive | When convenient |

Part A needs no code. Use the existing **`/app-admin/locations`** endpoints (an account with the *App data permission*), or the admin page if you have one. Please don't use raw SQL against production.

---

## 1. Rules (for the developer and any AI assistant)

The database is the **live production database shared by the E-Cell website, the E-Summit website and the app**. The dev server uses the same database.

1. **Touch only `CampusLocation`** (and its enum). **Don't change any website table** (`Event`, `User`, `Speaker`, …), not even to add a column. This is the app team's rule.
2. **Part B is add-only:** new **nullable** columns, or columns with a default. Don't rename, retype or drop anything. The current app must keep working before and after the migration.
3. Use the repo's **existing Prisma migration workflow**. No hand-written SQL on production, no `migrate reset`, no `db push --force-reset`.
4. **Prefer hiding to deleting:** to remove a place, `PATCH { "isActive": false }`.
5. **No secrets in docs or chat.** The app team never needs database credentials or AWS keys.
6. Keep `GET /locations` public and read-only. Hidden rows (`isActive = false`) must never be returned.

---

## 2. Part A: details for the existing places (data only)

Edit these 9 rows. IDs are from `GET /api/v1/locations` on December 13, 2026. Leave the coordinates as they are; they were checked on the map.

**Fixes included here:**
- `Central Canteen` and `Vinodini Hostel` both have `displayOrder` 6, so their order is random. The table below gives every place its own number, with gaps of 10 so new places can slot in later.
- The capitalisation of "VLTC front porch" doesn't match "VLTC Back Porch".

| id | displayOrder (new) | category | name (new, if changed) | description (new) | imageUrl |
|---|---|---|---|---|---|
| `cmxk2ah8z001001pe0af1dah6` | 10 | GATE | MNIT Main Gate | Entry point | *(optional photo)* |
| `cmxk1ds27000m01pemzolpqip` | 20 | VENUE | OAT | Open Air Theatre | |
| `loc_vltc` | 30 | VENUE | *VLTC Front Porch* | Hackathon | |
| `cmxk0trif000d01pe7bgbdpze` | 40 | VENUE | *SAC Lawn* | Influencer Summit | |
| `cmxk0ly3m000b01pedwyib084` | 50 | VENUE | VLTC Back Porch | Startup Expo | |
| `cmxk1arqu000k01pezhpidnp7` | 60 | FOOD | Central Canteen | *Food and drinks* | |
| `cmxk18814000h01pe8ao3hhxj` | 70 | HOSTEL | Vinodini Hostel | Accommodation for outstation participants | |
| `cmxk10tay000f01peijt5krpg` | 80 | PARKING | Parking | *Visitor parking* | |
| `cmxk28iyk000y01pe9jv6w3ta` | 90 | MEDICAL | Dispensary | First aid | |

**How to apply each row** (only send the fields that change):

```http
PATCH /api/v1/app-admin/locations/{id}
Authorization: Bearer <token of an account with the App data permission>
Content-Type: application/json

{ "description": "Entry point", "displayOrder": 10 }
```

**Description style:** short and plain, at most about 40 characters so it fits on one line in the app. Sentence case, no ending full stop, no emoji. Say what happens there or what it is, e.g. "Startup Expo", "First aid", "Open Air Theatre".

---

## 3. Part A: places to add (optional; fill in what applies)

These places were asked for earlier but aren't in the table yet. **Coordinates are required.** In Google Maps, long-press the exact spot and copy the two numbers. Delete any row you don't need.

| displayOrder | category | name | description | latitude | longitude |
|---|---|---|---|---|---|
| 15 | HELP_DESK | *Registration Desk* | *Registration and queries* | | |
| 35 | VENUE | *Prabha Bhawan* | | | |
| 45 | VENUE | *Central Lawn* | | | |
| 55 | VENUE | *Deeksha Sabhagar* | | | |
| 75 | HOSTEL | *(other hostels used for stay)* | *Accommodation for outstation participants* | | |
| 85 | WASHROOM | *Washrooms near VLTC* | | | |
| 95 | ATM | *ATM* | | | |

How to add one:

```http
POST /api/v1/app-admin/locations
Authorization: Bearer <token of an account with the App data permission>
Content-Type: application/json

{
  "name": "Registration Desk",
  "category": "HELP_DESK",
  "description": "Registration and queries",
  "latitude": 26.86xxxx,
  "longitude": 75.81xxxx,
  "displayOrder": 15
}
```

**Photos (optional, any row):** upload to the same S3 / CloudFront bucket the website uses, key prefix `locations/`, then set `imageUrl` to the full HTTPS URL. Use a square or 4:3 photo, at least 400 px wide and at most about 300 KB. In the app, the photo takes the icon's place on the row.

**How the app filters by category** (for choosing categories):

| App tile | Shows |
|---|---|
| All | every place |
| Venues | `VENUE` |
| Food | `FOOD` |
| Help | `HELP_DESK`, `MEDICAL` |
| Stay | `HOSTEL` |

`PARKING`, `WASHROOM`, `ATM`, `GATE` and `OTHER` appear only under **All**.

---

## 4. Part B: new optional columns (schema change, additive)

Each column below is **nullable or has a default**, so existing rows and the current app are unaffected. Delete any column you don't want before sending.

```prisma
model CampusLocation {
  // ... all existing fields unchanged ...

  /// Other names the same place goes by, used to match an event's free-text `venue`
  /// (e.g. ["VLTC", "Vivekananda Lecture Theatre Complex"]). Matching ignores case.
  aliases       String[]  @default([])

  /// Slugs of events held here (e.g. ["esummit27-startup-expo"]).
  /// Lets the app show "Directions" on an event's page without touching the Event table.
  eventSlugs    String[]  @default([])

  /// Free text, e.g. "8 AM to 10 PM" or "24 hours". Shown under the description.
  openingHours  String?
}
```

### 4.1 Why each column

| Column | Problem it solves | Example |
|---|---|---|
| `aliases` | An event's `venue` is free text ("VLTC"), while the place may be called "VLTC Front Porch", so the app can't link them today. | `["VLTC", "Vivekananda Lecture Theatre Complex"]` |
| `eventSlugs` | Lets an event page show a **Directions** button for its place. This works **without adding anything to the `Event` table** (a website table). | `["esummit27-startup-expo"]` |
| `openingHours` | People need to know when the canteen, dispensary or help desk is open. | `"8 AM to 10 PM"` |

You only need one of `aliases` or `eventSlugs`; both is fine. `eventSlugs` is exact; `aliases` also helps search.

### 4.2 Validation (in the `/app-admin/locations` POST and PATCH handlers)

| Column | Rule |
|---|---|
| `aliases` | Up to 10 strings, each trimmed, 1–100 characters |
| `eventSlugs` | Up to 20 strings, each matching `^[a-z0-9-]+$`. Don't check them against `Event` (a typo just won't match) |
| `openingHours` | Trimmed, at most 60 characters; `""` or `null` clears it |

### 4.3 API: add the fields to the existing responses (no new endpoints)

`GET /api/v1/locations`: each location gains the 3 fields (arrays always present, possibly empty; `openingHours` may be `null`):

```json
{
  "id": "cmxk0ly3m000b01pedwyib084",
  "name": "VLTC Back Porch",
  "category": "VENUE",
  "description": "Startup Expo",
  "latitude": 26.862437,
  "longitude": 75.814365,
  "imageUrl": null,
  "displayOrder": 50,
  "aliases": ["VLTC back"],
  "eventSlugs": ["esummit27-startup-expo"],
  "openingHours": null
}
```

The `GET`, `POST` and `PATCH` `/app-admin/locations` endpoints accept and return the same 3 fields.

### 4.4 Docs

- `mobile-api-v1.md` §6.5 and §7A: add the fields, then add a changelog line: *"1.18.0: `CampusLocation` gains `aliases`, `eventSlugs`, `openingHours` (optional). Additive."*
- `openapi-v1.yaml`: add the fields to the `CampusLocation` schema.
- `app-data-guide.md` §6: add the new columns to the location field list.

---

## 5. What the app will do

| When | App change |
|---|---|
| Part A data is in | Nothing to ship. Descriptions and photos appear on the next pull-to-refresh |
| Part B is live (1.18.0) | Event page: **Directions** button for events linked by `eventSlugs` / `aliases`. Campus list: opening hours under the description |

The app reads only fields that are documented. Until 1.18.0 is deployed, it ignores the new columns.

---

## 6. Checklist

**Part A (data)**
- [ ] 9 existing rows updated (§2)
- [ ] New places added with real coordinates (§3)
- [ ] Every row has its own `displayOrder`
- [ ] `GET /api/v1/locations` checked: descriptions present, order correct

**Part B (schema)**
- [ ] Only `CampusLocation` changed; no website table touched
- [ ] Migration created with the repo's Prisma workflow and applied on dev first
- [ ] `GET /locations` and `/app-admin/locations` return and accept the 3 fields
- [ ] Docs and OpenAPI updated, version `1.18.0`
- [ ] App team told it's live
