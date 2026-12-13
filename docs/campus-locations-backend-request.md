# Backend request: Campus Locations (table, API endpoint, admin page)

> **Superseded (December 11, 2026) by [`app-admin-backend-request.md`](./app-admin-backend-request.md).** That file includes this table and moves editing to the app's admin screen. Send that one instead.

**From:** E-Summit mobile app team
**To:** E-Summit website / backend developer
**Date:** December 11, 2026
**Target API version:** `1.12.0` (adds one public endpoint; nothing existing changes)

---

## 0. Summary (read this first)

The mobile app has a **Map** tab that lists campus places such as VLTC, OAT, hostels, canteen and help desk. Tapping a place opens **Google Maps on the phone** at that place's coordinates, the way a location shared in WhatsApp opens. The app has **no in-app map and needs no Google Maps API key**. It only needs each place's name, category and latitude/longitude.

Right now those places are hard-coded in the app. We want organisers to manage them from the website admin panel so they can be changed without an app update.

**Please build:**

| # | What | Required? |
|---|---|---|
| 1 | New table `CampusLocation` (Prisma model and migration) | **Yes** |
| 2 | Public endpoint `GET /api/v1/locations` | **Yes** |
| 3 | Admin page to add, edit, hide, reorder and delete locations | **Yes** |
| 4 | Seed row for VLTC (§5) | Yes |
| 5 | Update `mobile-api-v1.md` and `openapi-v1.yaml` | Yes |
| 6 | `Event.venueId` link to a location | **No. Later, only after sign-off (§9)** |

---

## 1. Rules (for the developer and any AI assistant)

These rules matter because **the database is the live production database shared by the E-Cell website, the E-Summit website and the app.** The testing server (`dev.esummit.ecellmnit.org.in`) uses the same database too.

1. **Add only.** Create one new table and one new enum. **Do not rename, change or delete any existing table, column, enum or enum value.**
2. **Use the repo's existing Prisma migration workflow.** Look in `prisma/migrations/` and the `package.json` scripts and do what the repo already does. Don't run hand-written SQL against production, and don't run `prisma migrate reset` or `prisma db push --force-reset`.
3. **Check for name clashes first.** Search `schema.prisma` for any existing model or enum called `CampusLocation`, `Location`, `Venue` or `LocationCategory`. If one exists, stop and tell the app team before continuing.
4. **Follow the existing v1 code style.** Copy the patterns from the `GET /speakers` route (`website/src/app/api/v1/speakers/`): the response envelope, error handling, Zod validation (if used) and how the Prisma client is imported.
5. **The new endpoint is read-only and public.** It needs no auth and no writes, and it must never return hidden (`isActive = false`) rows.
6. **Admin writes go through the existing admin panel and its existing admin auth check.** Don't create a new auth mechanism.
7. **No secrets in code or docs.** Don't share database credentials with the app team; the app needs only the public endpoint.

---

## 2. Database: Prisma schema

Add to `schema.prisma`:

```prisma
/// Category of a campus place. Shown as a label and filter in the app.
enum LocationCategory {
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

/// A place on campus that the app lists on its Map tab.
/// The app opens Google Maps at (latitude, longitude). No Maps API key is involved.
model CampusLocation {
  id           String           @id @default(cuid())
  name         String           // e.g. "VLTC". Required, 1–100 characters
  category     LocationCategory
  description  String?          @db.Text  // optional, e.g. "Ground floor, next to the main gate"
  latitude     Float            // decimal degrees, −90 to 90,   e.g. 26.862974
  longitude    Float            // decimal degrees, −180 to 180, e.g. 75.814440
  imageUrl     String?          // optional photo; S3/CloudFront, key prefix "locations/"
  displayOrder Int              @default(0)   // lower comes first in the app
  isActive     Boolean          @default(true) // false = hidden from the API, kept in the DB
  createdAt    DateTime         @default(now())
  updatedAt    DateTime         @updatedAt

  @@index([category])
  @@index([displayOrder])
}
```

Then create the migration the way the repo already does it, for example:

```bash
npx prisma migrate dev --name add_campus_location   # local: generates the migration
npx prisma migrate deploy                           # production: applies it (follow the repo's deploy process)
```

### 2.1 Column reference

| Column | Type | Required | Default | Rules / notes |
|---|---|---|---|---|
| `id` | String (cuid) | yes | `cuid()` | Primary key. Opaque to the app |
| `name` | String | yes | none | Trimmed, 1–100 characters |
| `category` | `LocationCategory` | yes | none | One of the 10 values above |
| `description` | Text | no | `null` | Plain text, at most 500 characters |
| `latitude` | Float | yes | none | −90 to 90. MNIT campus is about 26.86 |
| `longitude` | Float | yes | none | −180 to 180. MNIT campus is about 75.81 |
| `imageUrl` | String | no | `null` | Full HTTPS URL |
| `displayOrder` | Int | yes | `0` | Sort key, ascending |
| `isActive` | Boolean | yes | `true` | Hidden rows are never returned by the public API |
| `createdAt` | DateTime | yes | `now()` | |
| `updatedAt` | DateTime | yes | auto | |

### 2.2 Reference SQL (PostgreSQL, for review only)

This is roughly what Prisma should generate. **Use the Prisma-generated migration, not this SQL.**

```sql
CREATE TYPE "LocationCategory" AS ENUM
  ('HOSTEL','VENUE','FOOD','PARKING','HELP_DESK','MEDICAL','WASHROOM','ATM','GATE','OTHER');

CREATE TABLE "CampusLocation" (
  "id"           TEXT               NOT NULL,
  "name"         TEXT               NOT NULL,
  "category"     "LocationCategory" NOT NULL,
  "description"  TEXT,
  "latitude"     DOUBLE PRECISION   NOT NULL,
  "longitude"    DOUBLE PRECISION   NOT NULL,
  "imageUrl"     TEXT,
  "displayOrder" INTEGER            NOT NULL DEFAULT 0,
  "isActive"     BOOLEAN            NOT NULL DEFAULT true,
  "createdAt"    TIMESTAMP(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3)       NOT NULL,
  CONSTRAINT "CampusLocation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CampusLocation_category_idx"     ON "CampusLocation"("category");
CREATE INDEX "CampusLocation_displayOrder_idx" ON "CampusLocation"("displayOrder");
```

---

## 3. API: `GET /api/v1/locations`

**File:** `website/src/app/api/v1/locations/route.ts` (same structure as `/speakers`)

| | |
|---|---|
| Method | `GET` |
| Auth | **None** (public, like `/speakers`) |
| Query params | `category` (optional). One of the `LocationCategory` values, case-insensitive (`venue` and `VENUE` both work) |
| Returns | Only rows where `isActive = true`, ordered by `displayOrder` ASC, then `name` ASC |
| Caching (optional) | `Cache-Control: public, max-age=300` is fine. Locations rarely change |
| Rate limit | None needed beyond whatever the other public content endpoints have |

### 3.1 Success: `200`

```json
{
  "success": true,
  "data": {
    "locations": [
      {
        "id": "cm4abc123xyz",
        "name": "VLTC",
        "category": "VENUE",
        "description": null,
        "latitude": 26.862974,
        "longitude": 75.81444,
        "imageUrl": null,
        "displayOrder": 0
      }
    ]
  },
  "meta": { "timestamp": "2026-12-11T10:00:00.000Z" }
}
```

- **Fields returned:** `id`, `name`, `category`, `description`, `latitude`, `longitude`, `imageUrl`, `displayOrder`.
- **Do not return** `isActive`, `createdAt` or `updatedAt`.
- `description` and `imageUrl` may be `null`. Every other field is always present.
- An empty table returns `{ "locations": [] }` with status `200`, not `404`.

### 3.2 Errors

| Case | Status | `error.code` |
|---|---|---|
| `category` is not a valid value | 400 | `VALIDATION_ERROR` (`details.issues: [{ "path": "category", "message": "..." }]`) |
| Unexpected failure | 500 | `INTERNAL_SERVER_ERROR` |

### 3.3 Reference implementation (adapt to the repo's helpers)

```ts
// website/src/app/api/v1/locations/route.ts
// Sketch only: replace ok()/fail()/prisma imports with the helpers the /speakers route uses.
import { LocationCategory } from '@prisma/client';

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get('category');
  let category: LocationCategory | undefined;

  if (raw) {
    const upper = raw.toUpperCase();
    if (!(upper in LocationCategory)) {
      return fail(400, 'VALIDATION_ERROR', 'Unknown location category.', {
        issues: [{ path: 'category', message: `Must be one of: ${Object.keys(LocationCategory).join(', ')}` }],
      });
    }
    category = upper as LocationCategory;
  }

  const locations = await prisma.campusLocation.findMany({
    where: { isActive: true, ...(category && { category }) },
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    select: {
      id: true, name: true, category: true, description: true,
      latitude: true, longitude: true, imageUrl: true, displayOrder: true,
    },
  });

  return ok({ locations });
}
```

### 3.4 OpenAPI addition (`openapi-v1.yaml`)

```yaml
  /locations:
    get:
      tags: [Content]
      summary: Active campus locations, in display order (public)
      parameters:
        - name: category
          in: query
          required: false
          schema: { $ref: "#/components/schemas/LocationCategory" }
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema:
                allOf:
                  - $ref: "#/components/schemas/SuccessEnvelope"
                  - type: object
                    properties:
                      data:
                        type: object
                        properties:
                          locations:
                            type: array
                            items: { $ref: "#/components/schemas/CampusLocation" }
        "400": { $ref: "#/components/responses/ValidationError" }   # use the repo's existing name

# under components.schemas:
    LocationCategory:
      type: string
      enum: [HOSTEL, VENUE, FOOD, PARKING, HELP_DESK, MEDICAL, WASHROOM, ATM, GATE, OTHER]
    CampusLocation:
      type: object
      required: [id, name, category, latitude, longitude, displayOrder]
      properties:
        id:           { type: string }
        name:         { type: string }
        category:     { $ref: "#/components/schemas/LocationCategory" }
        description:  { type: string, nullable: true }
        latitude:     { type: number, format: double, example: 26.862974 }
        longitude:    { type: number, format: double, example: 75.81444 }
        imageUrl:     { type: string, nullable: true }
        displayOrder: { type: integer }
```

---

## 4. Admin panel (website `/admin`)

Add a **Campus Locations** page next to the existing content pages (Speakers, Sponsors and so on). Use the same layout, components and admin auth check.

| Feature | Details |
|---|---|
| List | Table of every location, including hidden ones: name, category, lat/lng, order, active toggle |
| Create / edit form | Fields: name, category (dropdown), description, latitude, longitude, image (optional), display order, active |
| Paste helper (nice to have) | One input that accepts `26.862974, 75.814440` (as copied from Google Maps) and fills latitude and longitude |
| Preview link | "Open in Google Maps" link on each row: `https://www.google.com/maps/search/?api=1&query=<lat>,<lng>`, so admins can check the pin |
| Hide / show | Toggle `isActive`. Prefer this over deleting |
| Delete | Hard delete, with a confirmation dialog |
| Audit | Log create, update and delete in the existing `AuditLog` with `entityType = "CampusLocation"`, the same way other admin actions do |

**Server-side validation on create and update:**
- `name`: required, trimmed, 1–100 characters.
- `category`: must be a `LocationCategory` value.
- `latitude`: a number from −90 to 90. `longitude`: a number from −180 to 180.
- `description`: at most 500 characters.
- `displayOrder`: an integer of 0 or more.
- **Campus sanity check (nice to have):** warn, don't block, if the point is far from MNIT Jaipur, for example outside latitude 26.85–26.88 or longitude 75.80–75.83. This catches latitude and longitude being swapped.

---

## 5. Seed data

Insert this row (through the admin page, a seed script or `prisma.campusLocation.create`):

| name | category | latitude | longitude | displayOrder |
|---|---|---|---|---|
| VLTC | VENUE | 26.862974 | 75.814440 | 0 |

The organisers will add these through the admin page once they have coordinates. They are listed here for reference only; don't invent coordinates:

OAT, every hostel, Central Canteen, Prabha Bhawan, SEC Lawn, Deeksha Sabhagar, Central Lawn, Help Desk.

---

## 6. How the app uses this (context only)

1. The app calls `GET /api/v1/locations` when the Map tab opens.
2. It shows one card per location: name, category and the number of events there.
3. Tapping a card opens `https://www.google.com/maps/search/?api=1&query=<latitude>,<longitude>`, which opens the Google Maps app (or the browser if it isn't installed).
4. The **Directions** button opens `https://www.google.com/maps/dir/?api=1&destination=<latitude>,<longitude>`.

The app never writes to this table and never needs database or AWS credentials.

---

## 7. Docs update (`mobile-api-v1.md`)

- Bump the version to **`1.12.0`** and add a "New in 1.12.0" line: *Campus locations (`GET /locations`, §6.5).*
- Add **§6.5 Campus locations — `GET /locations`** with the content of §3 of this file.
- Add the endpoint to the **§8 Endpoint summary** table.

---

## 8. Acceptance checklist

- [ ] The migration only **adds** `LocationCategory` and `CampusLocation`. `git diff` of `schema.prisma` shows no other changes.
- [ ] The E-Cell and E-Summit websites still build and work after the migration.
- [ ] `GET /api/v1/locations` returns `200` with the envelope in §3.1 and the VLTC row.
- [ ] `GET /api/v1/locations?category=venue` returns only VENUE rows.
- [ ] `GET /api/v1/locations?category=abc` returns `400 VALIDATION_ERROR`.
- [ ] A location with `isActive = false` does **not** appear in the API response.
- [ ] Rows come back sorted by `displayOrder`, then `name`.
- [ ] The admin page can create, edit, hide and delete a location, and every action is written to `AuditLog`.
- [ ] Only admins can reach the admin page and its write routes (check by calling them without auth).
- [ ] `mobile-api-v1.md` and `openapi-v1.yaml` are updated to `1.12.0`.
- [ ] Deployed to dev first, then to production. Tell the app team when it's live.

---

## 9. Not in this change (later, needs sign-off)

**`Event.venueId` (FK → `CampusLocation`, nullable, `onDelete: SetNull`)** would let each event link to its venue for a Directions button on the event page. It touches the shared `Event` table, so it needs the E-Cell lead's approval first. **Don't add it in this change.** The existing `Event.location` text stays as it is.
