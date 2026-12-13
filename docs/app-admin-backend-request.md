# Backend request: App-only content tables and app admin API

**From:** E-Summit mobile app team
**To:** E-Summit website / backend developer
**Date:** December 11, 2026
**Target API version:** `1.12.0`
**Replaces:** `campus-locations-backend-request.md`. Campus locations are included here as `AppCampusLocation` (§3.7).

---

## 0. Summary (read this first)

The mobile app shows content that the v1 API doesn't provide: summit info, announcements, FAQ, help and emergency contacts, campus map locations, speakers, sponsors and extra info pages. Today all of it is hard-coded in the app.

We want this content stored **in the existing E-Summit database, in new tables that belong to the app only**, and edited from a **hidden admin screen inside the app**. Only people listed in the new `AppAdmin` table can see or use that screen. To start with, that's the app developer (`2025umt1409@mnit.ac.in`, see §7). Regular app users only read the content.

**The key rule: website tables are not touched.** Every new table starts with `App`. No existing table, column, enum or relation changes, including `User`, `Event`, `Speaker`, `Sponsor` and `AuditLog`. The website keeps working exactly as it does today.

**Please build:**

| # | What | Section |
|---|---|---|
| 1 | 11 new `App*` tables (+ their enums) via a Prisma migration | §3 |
| 2 | Public read endpoints `GET /api/v1/app/content` and `GET /api/v1/app/pages/{slug}` | §5 |
| 3 | App admin endpoints under `/api/v1/app-admin/...` | §6 |
| 4 | Seed data (first admin, summit info, app config, VLTC) | §7 |
| 5 | Update `mobile-api-v1.md` and `openapi-v1.yaml` to `1.12.0` | §8 |

---

## 1. Rules (for the developer and any AI assistant)

The database is the **live production database shared by the E-Cell website, the E-Summit website and the app**. The testing server (`dev.esummit.ecellmnit.org.in`) uses the same database.

1. **New tables only, all named `App*`.** Do not rename, change or delete any existing table, column, enum, enum value or index.
2. **No Prisma relations to website models.** Don't add fields to `User`, `Event` or any other existing model, not even back-relation fields. Where an app table needs to refer to a user or event, it stores a **plain string** (`userId`, `eventSlug`) with no foreign key. This keeps `schema.prisma` unchanged for every website model.
3. **Reading website tables is fine; writing to them is not.** The admin check may read `User` (to find a user by email). Nothing in this request writes to a website table.
4. **App admin actions are logged in the new `AppAdminLog` table**, not in the website's `AuditLog`.
5. **Check for name clashes first.** Search `schema.prisma` for every model and enum name in §3. If any already exists, stop and tell the app team.
6. **Use the repo's existing Prisma migration workflow** (`prisma/migrations/`, `package.json` scripts). No hand-written SQL on production, and never run `migrate reset` or `db push --force-reset`.
7. **Check the generated migration SQL:** it may contain only `CREATE TYPE`, `CREATE TABLE`, `CREATE INDEX` and foreign keys *between new `App*` tables*. Any `ALTER TABLE` on an existing table means something is wrong.
8. **Follow the existing v1 code style.** Reuse the helpers from current routes: the response envelope, error codes, Zod validation, the Bearer-token auth helper, rate limiting and the Prisma client.
9. **Check admin access on the server, on every admin request.** The hidden screen in the app is only convenience; the API is the real gate.
10. **No secrets in code or docs.** The app only ever gets the public API.

---

## 2. Table overview

| Table | What it stores | Read by | Written by |
|---|---|---|---|
| `AppAdmin` | Who can use the app admin screen | API only | App admins with role OWNER |
| `AppAdminLog` | History of every admin change | App admins | API (automatically) |
| `AppConfig` | Single row: app versions, maintenance switch, feature switches | Everyone | App admins |
| `AppSummitInfo` | Single row: summit name, dates, tagline, about, social links | Everyone | App admins |
| `AppAnnouncement` | Home screen notices ("Venue changed to OAT") | Everyone | App admins |
| `AppFaqItem` | Questions and answers | Everyone | App admins |
| `AppHelpContact` | Help desk, medical, security and coordinator contacts; `isEmergency` marks emergency ones | Everyone | App admins |
| `AppCampusLocation` | Map places with coordinates | Everyone | App admins |
| `AppSpeaker` | This year's and past speakers shown in the app | Everyone | App admins |
| `AppSponsor` | Sponsors shown in the app | Everyone | App admins |
| `AppInfoPage` | Extra sections ("Dress code", "Hostel rules", "Travel to MNIT") | Everyone | App admins |

`AppSpeaker` and `AppSponsor` are **separate from** the website's `Speaker` and `Sponsor` tables. The website's tables and the `GET /speakers` and `GET /sponsors` endpoints stay exactly as they are.

---

## 3. Database: Prisma schema

Add all of the following to `schema.prisma`. Comments explain each field for both humans and AI.

### 3.1 `AppAdmin`: who can use the app admin screen

```prisma
enum AppAdminRole {
  OWNER   // everything, including adding and removing other app admins
  EDITOR  // edit content only
}

/// App-only admin list. Separate from User.role: being an app admin gives
/// NO access to the website admin panel, and website admins are NOT app admins.
/// userId is a plain string (no relation) so the User model is not changed.
model AppAdmin {
  id        String       @id @default(cuid())
  userId    String       @unique  // User.id of the admin
  email     String                // copy of the user's email when added, for display only
  role      AppAdminRole @default(EDITOR)
  addedById String?               // User.id of the admin who added this one (null for the seed)
  createdAt DateTime     @default(now())
  updatedAt DateTime     @updatedAt
}
```

If a user deletes their account, their `AppAdmin` row stays but can never match again, because the user ID no longer exists. An OWNER can remove it from the admin list (§6.6). The account deletion code doesn't need to change.

### 3.2 `AppAdminLog`: history of admin changes

```prisma
enum AppAdminAction {
  CREATE
  UPDATE
  DELETE
  REORDER
}

model AppAdminLog {
  id         String         @id @default(cuid())
  adminId    String         // User.id of the admin (plain string, no relation)
  adminEmail String         // copy, so the log stays readable
  action     AppAdminAction
  entityType String         // table name, e.g. "AppAnnouncement"
  entityId   String?        // row id; null for REORDER of many rows
  details    Json           @default("{}") // for UPDATE: { "before": {…changed fields}, "after": {…} }
  createdAt  DateTime       @default(now())

  @@index([entityType, entityId])
  @@index([createdAt])
}
```

### 3.3 `AppConfig`: single row of app settings

```prisma
/// Always exactly one row, id = "main".
model AppConfig {
  id                         String   @id @default("main")
  minSupportedVersionAndroid String?  // e.g. "1.0.0"; older apps are told they must update
  minSupportedVersionIos     String?
  latestVersionAndroid       String?  // newer version available → app shows "Update available"
  latestVersionIos           String?
  androidStoreUrl            String?
  iosStoreUrl                String?
  maintenanceMode            Boolean  @default(false) // true → app shows maintenanceMessage instead of content
  maintenanceMessage         String?
  /// Turn app sections on and off without an app update.
  /// Shape: { "map": true, "speakers": true, "sponsors": true, "faq": true, "help": true }
  /// Unknown keys are ignored by the app; a missing key counts as true.
  features                   Json     @default("{}")
  updatedAt                  DateTime @updatedAt
}
```

### 3.4 `AppSummitInfo`: single row of summit details

```prisma
/// Always exactly one row, id = "main".
model AppSummitInfo {
  id           String   @id @default("main")
  name         String   // "E-Summit ’27"
  tagline      String?  // "E-Cell MNIT Jaipur’s entrepreneurship summit."
  about        String?  @db.Text  // plain text, line breaks kept
  startDate    DateTime @db.Date  // 2027-01-15 (India date)
  endDate      DateTime @db.Date  // 2027-01-17
  /// Day labels for the schedule. Shape: [{ "label": "Day 1", "date": "2027-01-15" }, ...]
  days         Json     @default("[]")
  venueText    String?  // "MNIT Jaipur"
  bannerUrl    String?  // optional Home banner image
  websiteUrl   String?
  instagramUrl String?
  linkedinUrl  String?
  youtubeUrl   String?
  contactEmail String?
  updatedAt    DateTime @updatedAt
}
```

### 3.5 `AppAnnouncement`: notices on the Home screen

```prisma
enum AppAnnouncementPriority {
  NORMAL     // regular card
  IMPORTANT  // highlighted card
  URGENT     // red banner at the top of Home
}

model AppAnnouncement {
  id        String                  @id @default(cuid())
  title     String                  // 1–120 characters
  body      String                  @db.Text  // plain text, at most 2000 characters
  priority  AppAnnouncementPriority @default(NORMAL)
  imageUrl  String?
  linkUrl   String?                 // optional button link: https://… or an app link esummit://…
  linkLabel String?                 // button text, e.g. "View event"
  isPinned  Boolean                 @default(false) // pinned ones come first
  startsAt  DateTime?               // hidden before this time; null = visible now
  expiresAt DateTime?               // hidden after this time; null = never expires
  isActive  Boolean                 @default(true)
  createdAt DateTime                @default(now())
  updatedAt DateTime                @updatedAt

  @@index([isActive, startsAt, expiresAt])
}
```

### 3.6 `AppFaqItem`

```prisma
model AppFaqItem {
  id           String   @id @default(cuid())
  question     String   // 1–200 characters
  answer       String   @db.Text  // plain text, at most 3000 characters
  category     String?  // optional group heading, e.g. "Passes", "Travel"
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([displayOrder])
}
```

### 3.7 `AppHelpContact`: help and emergency contacts

```prisma
enum AppHelpContactCategory {
  HELPDESK
  SECURITY
  MEDICAL
  TRANSPORT
  COORDINATOR
  OTHER
}

model AppHelpContact {
  id           String                 @id @default(cuid())
  label        String                 // "Help Desk", "Campus Dispensary"
  description  String?                // "Open 8 AM–10 PM, near VLTC"
  category     AppHelpContactCategory
  phone        String?                // E.164 preferred: "+919876543210". At least one of phone / whatsapp / email is required
  whatsapp     String?                // E.164
  email        String?
  isEmergency  Boolean                @default(false) // true → shown in the Emergency section and on the SOS button
  displayOrder Int                    @default(0)
  isActive     Boolean                @default(true)
  createdAt    DateTime               @default(now())
  updatedAt    DateTime               @updatedAt

  @@index([isEmergency, displayOrder])
}
```

### 3.8 `AppCampusLocation`: map places

```prisma
enum AppLocationCategory {
  HOSTEL
  VENUE       // event venues: VLTC, OAT, auditoriums, lawns
  FOOD        // existing campus canteens and stalls (the event provides no food)
  PARKING
  HELP_DESK
  MEDICAL
  WASHROOM
  ATM
  GATE
  OTHER
}

/// The app opens Google Maps at (latitude, longitude). No Maps API key is involved.
model AppCampusLocation {
  id           String              @id @default(cuid())
  name         String              // "VLTC", 1–100 characters
  category     AppLocationCategory
  description  String?             @db.Text
  latitude     Float               // −90 to 90,   e.g. 26.862974
  longitude    Float               // −180 to 180, e.g. 75.814440
  imageUrl     String?
  displayOrder Int                 @default(0)
  isActive     Boolean             @default(true)
  createdAt    DateTime            @default(now())
  updatedAt    DateTime            @updatedAt

  @@index([category])
  @@index([displayOrder])
}
```

### 3.9 `AppSpeaker`: speakers shown in the app

```prisma
enum AppSpeakerCategory {
  FOUNDER
  INVESTOR
  INDUSTRY
  OTHER
}

/// Covers this year's speakers and past speakers (isPast = true).
model AppSpeaker {
  id              String             @id @default(cuid())
  name            String             // 1–100 characters
  designation     String?            // "Founder & CEO"
  organization    String?            // "Acme Labs"
  category        AppSpeakerCategory @default(OTHER)
  bio             String?            @db.Text  // plain text, at most 3000 characters
  photoUrl        String?
  linkedinUrl     String?
  talkTitle       String?            // "Building for Bharat"
  eventSlug       String?            // slug of the v1 event where they speak (plain string, no relation). The app links to that event
  sessionStartsAt DateTime?          // when their talk starts
  isKeynote       Boolean            @default(false)
  isPast          Boolean            @default(false) // true → shown under "Past speakers"
  year            Int?               // edition year, mainly for past speakers, e.g. 2026
  displayOrder    Int                @default(0)
  isActive        Boolean            @default(true)
  createdAt       DateTime           @default(now())
  updatedAt       DateTime           @updatedAt

  @@index([isPast, displayOrder])
}
```

### 3.10 `AppSponsor`: sponsors shown in the app

```prisma
model AppSponsor {
  id           String   @id @default(cuid())
  name         String   // 1–100 characters
  tier         String?  // free text, e.g. "Title", "Gold", "Associate". The app groups by tier in display order
  logoUrl      String?
  websiteUrl   String?
  description  String?  // one or two lines
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([displayOrder])
}
```

### 3.11 `AppInfoPage`: extra sections

For any section that doesn't fit the other tables, such as "Dress code", "Hostel rules", "How to reach MNIT" or "Code of conduct". New sections can be added without an app update.

```prisma
model AppInfoPage {
  id           String   @id @default(cuid())
  slug         String   @unique  // "dress-code"; lowercase letters, numbers and dashes. App link: esummit://info/dress-code
  title        String   // "Dress Code"
  icon         String?  // icon name from the app's icon set, e.g. "shirt", "bed", "bus". Unknown → default icon
  summary      String?  // one line shown in the list
  body         String   @db.Text  // Markdown (headings, bold, lists, links). At most 20,000 characters
  showOnHome   Boolean  @default(false) // also show a shortcut card on Home
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([displayOrder])
}
```

---

## 4. Field validation (apply on every admin create and update)

| Rule | Applies to |
|---|---|
| Trim all strings; an empty string becomes `null` for optional fields | all |
| URLs must be `https://` (or `esummit://` for `AppAnnouncement.linkUrl`) | all `*Url` fields |
| `displayOrder`: integer of 0 or more | all ordered tables |
| `latitude` −90…90, `longitude` −180…180. **Warn** (don't block) if outside MNIT (lat 26.85–26.88, lng 75.80–75.83) | `AppCampusLocation` |
| At least one of `phone`, `whatsapp`, `email` | `AppHelpContact` |
| Phone numbers: digits, spaces, `+`, `-` only; store as E.164 if possible | `AppHelpContact` |
| `expiresAt` must be after `startsAt` when both are set | `AppAnnouncement` |
| `slug`: `^[a-z0-9]+(-[a-z0-9]+)*$`, unique | `AppInfoPage` |
| `eventSlug`, if set, should match an existing event slug. **Warn** (don't block) if not found | `AppSpeaker` |
| `year`: 2000–2100 | `AppSpeaker` |
| `endDate` ≥ `startDate`; every `days[].date` within that range | `AppSummitInfo` |
| `features` must be an object of `string → boolean` | `AppConfig` |
| Version strings: `^\d+\.\d+\.\d+$` | `AppConfig` |

Validation failures return `400 VALIDATION_ERROR` with `details.issues`, the same as the existing endpoints. "Warn" rules don't fail the request; return them in `meta.warnings: ["…"]` so the app can show them.

---

## 5. Public endpoints (read-only)

### 5.1 `GET /api/v1/app/content`: all app content in one call

- **Auth:** none (public).
- **Called by the app:** on launch and on pull-to-refresh. The app caches the last response for offline use.
- **Caching:** send `Cache-Control: public, max-age=60` and an `ETag`, and support `If-None-Match` → `304`. Content rarely changes, and this keeps load low on event day.

**Filtering and sorting (on the server):**
- Every list returns only `isActive = true` rows.
- `announcements`: also `startsAt` is null or ≤ now, and `expiresAt` is null or > now. Sort: `isPinned` DESC, priority (URGENT, IMPORTANT, NORMAL), `createdAt` DESC.
- `faq`, `helpContacts`, `locations`, `speakers`, `sponsors` and `infoPages`: sort by `displayOrder` ASC, then by question, label or name ASC.
- `speakers` includes past speakers; the app splits them using `isPast`.
- `infoPages` in this list leave out `body` (it can be long). The full page comes from §5.2.
- `summit` or `config` may be `null` if the row doesn't exist yet. The app then uses its built-in values.

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "updatedAt": "2026-12-11T10:00:00.000Z",
    "config": {
      "minSupportedVersionAndroid": "1.0.0",
      "minSupportedVersionIos": "1.0.0",
      "latestVersionAndroid": "1.0.2",
      "latestVersionIos": "1.0.2",
      "androidStoreUrl": "https://play.google.com/store/apps/details?id=org.ecellmnit.esummit",
      "iosStoreUrl": null,
      "maintenanceMode": false,
      "maintenanceMessage": null,
      "features": { "map": true }
    },
    "summit": {
      "name": "E-Summit ’27",
      "tagline": "E-Cell MNIT Jaipur’s entrepreneurship summit.",
      "about": "…",
      "startDate": "2027-01-15",
      "endDate": "2027-01-17",
      "days": [{ "label": "Day 1", "date": "2027-01-15" }],
      "venueText": "MNIT Jaipur",
      "bannerUrl": null,
      "websiteUrl": "https://esummit.ecellmnit.org.in",
      "instagramUrl": null, "linkedinUrl": null, "youtubeUrl": null,
      "contactEmail": null
    },
    "announcements": [
      {
        "id": "cm…", "title": "Venue changed", "body": "Event Name 3 has moved to OAT.",
        "priority": "IMPORTANT", "imageUrl": null, "linkUrl": "esummit://event/event-name-3",
        "linkLabel": "View event", "isPinned": true,
        "startsAt": null, "expiresAt": "2027-01-16T18:30:00.000Z", "createdAt": "2026-12-11T10:00:00.000Z"
      }
    ],
    "faq": [
      { "id": "cm…", "question": "Is food provided?", "answer": "No…", "category": "General", "displayOrder": 0 }
    ],
    "helpContacts": [
      {
        "id": "cm…", "label": "Help Desk", "description": "Near VLTC, 8 AM–10 PM", "category": "HELPDESK",
        "phone": "+919800000000", "whatsapp": null, "email": null, "isEmergency": false, "displayOrder": 0
      }
    ],
    "locations": [
      {
        "id": "cm…", "name": "VLTC", "category": "VENUE", "description": null,
        "latitude": 26.862974, "longitude": 75.81444, "imageUrl": null, "displayOrder": 0
      }
    ],
    "speakers": [
      {
        "id": "cm…", "name": "Priya Sharma", "designation": "Founder & CEO", "organization": "Acme Labs",
        "category": "FOUNDER", "bio": "…", "photoUrl": null, "linkedinUrl": null,
        "talkTitle": "Building for Bharat", "eventSlug": "keynote-day-1",
        "sessionStartsAt": "2027-01-15T05:30:00.000Z", "isKeynote": true,
        "isPast": false, "year": 2027, "displayOrder": 0
      }
    ],
    "sponsors": [
      {
        "id": "cm…", "name": "Acme", "tier": "Gold", "logoUrl": "https://…",
        "websiteUrl": "https://acme.com", "description": null, "displayOrder": 0
      }
    ],
    "infoPages": [
      { "id": "cm…", "slug": "dress-code", "title": "Dress Code", "icon": "shirt", "summary": "What to wear", "showOnHome": false, "displayOrder": 0 }
    ]
  },
  "meta": { "timestamp": "2026-12-11T10:00:00.000Z" }
}
```

`data.updatedAt` is the newest `updatedAt` across all these tables, so the app can tell whether anything changed.

**Never returned publicly:** `isActive`, or anything from `AppAdmin` or `AppAdminLog`.

### 5.2 `GET /api/v1/app/pages/{slug}`: one info page

- **Auth:** none. Returns the full page including `body` (Markdown), or `404 NOT_FOUND` if the page doesn't exist or is hidden.

```json
{ "success": true, "data": { "page": { "id": "cm…", "slug": "dress-code", "title": "Dress Code", "icon": "shirt", "summary": "…", "body": "## Day 1\n…", "updatedAt": "…" } }, "meta": { "timestamp": "…" } }
```

---

## 6. App admin endpoints

### 6.0 Rules for every `/app-admin/*` endpoint

1. **Auth:** Bearer token (the same as other signed-in endpoints). No token → `401 UNAUTHORIZED`.
2. **Admin check on every request:** find an `AppAdmin` row with `userId` = the signed-in user's ID. No row → `403 FORBIDDEN` (message: "You don't have access to the app admin.").
3. **OWNER-only endpoints** (managing admins, §6.4): an EDITOR gets `403 FORBIDDEN`.
4. **Rate limit:** 120 requests per minute per user.
5. **Log:** every create, update, delete and reorder writes one `AppAdminLog` row (§3.2) in the same transaction as the change.
6. **Admin lists include hidden rows** (`isActive = false`) and every field, so admins can turn them back on.
7. **Delete:** hard delete. The app asks the admin to confirm first and suggests "Hide" (`isActive = false`) instead.
8. **Responses** use the normal envelope. Create and update return the saved row as `data.item`.

### 6.1 Check access: `GET /app-admin/me`

The app calls this after sign-in to decide whether to show the hidden admin screen.
- App admin → `200 { "isAppAdmin": true, "role": "OWNER" }`
- Signed in, not an admin → `200 { "isAppAdmin": false, "role": null }` (**not** a 403, so the app can just hide the screen)

### 6.2 Standard CRUD (same shape for every list resource)

| `{resource}` | Table |
|---|---|
| `announcements` | `AppAnnouncement` |
| `faq` | `AppFaqItem` |
| `help-contacts` | `AppHelpContact` |
| `locations` | `AppCampusLocation` |
| `speakers` | `AppSpeaker` |
| `sponsors` | `AppSponsor` |
| `info-pages` | `AppInfoPage` |

| Method and path | Does | Body | Returns |
|---|---|---|---|
| `GET /app-admin/{resource}` | List all rows, hidden ones included | none | `{ items: [...] }` |
| `GET /app-admin/{resource}/{id}` | One row | none | `{ item }` or `404 NOT_FOUND` |
| `POST /app-admin/{resource}` | Create | fields from §3 (no `id` or timestamps) | `201 { item }` |
| `PATCH /app-admin/{resource}/{id}` | Update the fields sent (partial) | any editable fields | `{ item }` |
| `DELETE /app-admin/{resource}/{id}` | Hard delete | none | `{ deleted: true }` |
| `POST /app-admin/{resource}/reorder` | Set `displayOrder` for many rows at once | `{ "ids": ["id1", "id2", …] }`: new order, index = displayOrder | `{ items }` |

- `reorder` applies to every resource except `announcements` (they're ordered by pin, priority and date). It runs in one transaction and writes one `REORDER` log row.
- Optional list filters: `announcements?status=active|scheduled|expired|hidden`, `speakers?isPast=true|false`, `locations?category=VENUE`.
- A duplicate `AppInfoPage.slug` → `409` with code `CONFLICT` (or the repo's existing equivalent).

### 6.3 Single-row settings

| Method and path | Does |
|---|---|
| `GET /app-admin/summit` | Get `AppSummitInfo` (or `null`) |
| `PUT /app-admin/summit` | Create or replace it (upsert `id = "main"`) |
| `GET /app-admin/config` | Get `AppConfig` (or `null`) |
| `PUT /app-admin/config` | Create or replace it (upsert `id = "main"`) |

### 6.4 Managing app admins (OWNER only)

| Method and path | Body | Does |
|---|---|---|
| `GET /app-admin/admins` | none | List: `[{ id, userId, email, role, createdAt }]` |
| `POST /app-admin/admins` | `{ "email": "…", "role": "EDITOR" }` | Looks up the existing user by email (read-only on `User`) and adds them. Unknown email → `404 NOT_FOUND`. Already an admin → `409 CONFLICT` |
| `PATCH /app-admin/admins/{id}` | `{ "role": "OWNER" }` | Change role |
| `DELETE /app-admin/admins/{id}` | none | Remove admin access |

Guard: the **last OWNER can't be removed or demoted** (→ `400 VALIDATION_ERROR`, "There must be at least one owner.").

### 6.5 Change history: `GET /app-admin/logs`

Query: `?entityType=AppAnnouncement&entityId=…&limit=50&cursor=…`. Returns the newest first: `{ items: [{ id, adminEmail, action, entityType, entityId, details, createdAt }], nextCursor }`.

### 6.6 Image uploads (optional, phase 2)

Phase 1: admins paste an image URL. Phase 2, if wanted:

`POST /app-admin/uploads` with `{ "folder": "announcements" | "locations" | "speakers" | "sponsors" | "info-pages" | "summit", "contentType": "image/jpeg" | "image/png" | "image/webp", "sizeBytes": 123456 }` returns `{ "uploadUrl": "<S3 presigned PUT, valid 5 min>", "fileUrl": "<public CloudFront URL>" }`. Maximum 5 MB. Key: `app/<folder>/<cuid>.<ext>`.

---

## 7. Seed data

Run once after the migration (seed script or Prisma Studio):

1. **First app admin:** an `AppAdmin` row with `role = OWNER` for the app developer's account, **`2025umt1409@mnit.ac.in`**. Look up that `User` by email (read-only), then insert `userId` = their `User.id` and `email` = `2025umt1409@mnit.ac.in`. This account may already be an admin on the website, but it still needs this row: app admin access comes only from `AppAdmin`.
2. **`AppSummitInfo`** (`id = "main"`): name `E-Summit ’27`, tagline `E-Cell MNIT Jaipur’s entrepreneurship summit.`, startDate `2027-01-15`, endDate `2027-01-17`, days `[{"label":"Day 1","date":"2027-01-15"},{"label":"Day 2","date":"2027-01-16"},{"label":"Day 3","date":"2027-01-17"}]`, venueText `MNIT Jaipur`.
3. **`AppConfig`** (`id = "main"`): all defaults; `features` = `{}`.
4. **`AppCampusLocation`:** `VLTC`, `VENUE`, `26.862974`, `75.814440`, displayOrder `0`.

Everything else is added from the app admin screen.

---

## 8. Docs update

In `mobile-api-v1.md`:
- Bump to **`1.12.0`** with a "New in 1.12.0" line: *App content (`GET /app/content`, `GET /app/pages/{slug}`) and the app admin API (`/app-admin/*`), backed by new app-only tables.*
- New sections for §5 and §6 of this file, and new rows in the §8 Endpoint summary.
- §7 currently says "the app has no admin panel". Update it to: *"The app has an admin screen for app-only content (`App*` tables), limited to `AppAdmin` users. Events, registrations, passes, users and the website's content are still managed only on the website."*
- New error code `CONFLICT` (409), if the repo doesn't already have an equivalent.
- Mirror everything in `openapi-v1.yaml`.

---

## 9. Acceptance checklist

**Database**
- [ ] `git diff prisma/schema.prisma` shows only **added** `App*` models and enums. No existing model has changed.
- [ ] The migration SQL has no `ALTER TABLE` on any existing table.
- [ ] Both websites build and work exactly as before.

**Public**
- [ ] `GET /app/content` returns every section, with hidden, not-yet-started and expired items left out.
- [ ] Rows come back in the documented order.
- [ ] `ETag` and `If-None-Match` → `304` work.
- [ ] `GET /app/pages/{slug}` returns `404` for a missing or hidden page.

**Admin**
- [ ] Every `/app-admin/*` endpoint returns `401` without a token and `403` for a signed-in non-admin.
- [ ] A website admin who isn't in `AppAdmin` gets `403`.
- [ ] `GET /app-admin/me` returns `isAppAdmin: false` (not 403) for a non-admin.
- [ ] Create, update, delete and reorder work for every resource, and each writes an `AppAdminLog` row.
- [ ] An EDITOR can't manage admins, and the last OWNER can't be removed.

**Release**
- [ ] Deployed to dev first, then production. `mobile-api-v1.md` and `openapi-v1.yaml` are at `1.12.0`. The app team has been told.

---

## 10. Decision needed from the organisers

The API guide currently says "the app has no admin panel". This request adds a limited one, only for the new app-only tables and only for `AppAdmin` users. Website data isn't affected.

## 11. Not in this request (later)

- **Event → venue link:** an app-only table `AppEventVenue (eventSlug unique, locationId → AppCampusLocation)` so event pages can show directions. The `Event` table stays unchanged.
- Push notification campaigns, and sending a push when an announcement is posted.
- Server-driven Home layout.
