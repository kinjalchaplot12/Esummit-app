# Backend request: Emergency contacts (app-only table + endpoints)

**From:** E-Summit mobile app team
**To:** E-Summit website / backend developer
**Date:** December 14, 2026
**Target API version:** `1.21.0` (adds one table, one public endpoint and admin endpoints; nothing existing changes)

---

## 0. Summary

The app's **Profile → Emergency contacts** screen lists the people attendees can call during the summit (help desk, medical, security, coordinators). Each row shows a **name**, below it the person's **position**, and a **call button** on the right that opens the phone's dialer.

The app can't store this anywhere today, and app-only content is never hard-coded in the app. Please add it the same way as **campus locations** (§6.5 and §7A of `mobile-api-v1.md`): an app-only table, a public read endpoint, and `/app-admin/...` endpoints behind the existing **App data permission**.

| # | What | Required? |
|---|---|---|
| 1 | New table `AppEmergencyContact` (Prisma model + migration) | **Yes** |
| 2 | Public `GET /api/v1/emergency-contacts` | **Yes** |
| 3 | `GET/POST/PATCH/DELETE /api/v1/app-admin/emergency-contacts` (App data permission) | **Yes** |
| 4 | Update `mobile-api-v1.md`, `openapi-v1.yaml`, `app-data-guide.md` | Yes |

This replaces the `AppHelpContact` part (§3.7) of `app-admin-backend-request.md` for now; that one had no field for a person's position.

---

## 1. Rules

The database is the live production database shared by the E-Cell website, the E-Summit website and the app (the testing server uses it too).

1. **Add only.** One new table. Don't rename, change or delete any existing table, column, enum or enum value. No website table is touched.
2. Use the repo's existing Prisma migration workflow. No hand-written SQL on production, no `migrate reset`, no `db push --force-reset`.
3. Check for a name clash first (`EmergencyContact`, `AppEmergencyContact`). If one exists, stop and tell the app team.
4. Copy the code style of the campus-locations routes (`/locations` and `/app-admin/locations`): envelope, errors, Zod validation, audit log.
5. The public endpoint is read-only, needs no auth, and never returns hidden (`isActive = false`) rows.
6. No secrets in code or docs. The app only needs the endpoints.

---

## 2. Database

One new table, **`AppEmergencyContact`**. It is used only by the app and has no links to any website table.

### 2.1 Columns

| Column | Type | Required | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | String (cuid) | yes | `cuid()` | Primary key |
| `name` | String | yes | none | Person or desk, e.g. "Rahul Verma", "Medical room". 2–100 characters. Shown as the row title |
| `position` | String | no | `null` | e.g. "Overall coordinator", "Campus doctor". Up to 100 characters. Shown under the name |
| `phone` | String | yes | none | The number the call button dials, e.g. `+919800000000`. Digits, `+`, spaces, `-`, brackets; at least 7 digits |
| `displayOrder` | Int | yes | `0` | Sort key, ascending (smallest first) |
| `isActive` | Boolean | yes | `true` | `false` hides the row; hidden rows are never returned by the public API |
| `createdAt` | DateTime | yes | `now()` | |
| `updatedAt` | DateTime | yes | auto | Set by Prisma on every change |

Index: (`isActive`, `displayOrder`), for the public list.

Example of how the rows look (sample data only, **don't seed these**; organisers add the real contacts):

| name | position | phone | displayOrder | isActive |
| :--- | :--- | :--- | :--- | :--- |
| Rahul Verma | Overall coordinator | +919800000000 | 0 | true |
| Medical room | Open 8 am to 10 pm | +911412529000 | 1 | true |

### 2.2 Prisma model (add to `schema.prisma`)

```prisma
/// App-only: people attendees can call during the summit (Profile → Emergency contacts).
model AppEmergencyContact {
  id           String   @id @default(cuid())
  name         String   // "Rahul Verma" or "Medical room"
  position     String?  // "Overall coordinator", "Campus doctor"; shown under the name
  phone        String   // what the dialer gets, e.g. "+919800000000"
  displayOrder Int      @default(0)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([isActive, displayOrder])
}
```

### 2.3 Reference SQL (PostgreSQL, for review only)

This is roughly what `prisma migrate dev` should generate. **Use the Prisma-generated migration, not this SQL**, and run it the way the repo already deploys migrations to the AWS database. Check the generated file before deploying: it must contain only this `CREATE TABLE` and `CREATE INDEX`. Any `ALTER TABLE` or `DROP` means something is wrong; stop and don't deploy it.

```sql
CREATE TABLE "AppEmergencyContact" (
  "id"           TEXT         NOT NULL,
  "name"         TEXT         NOT NULL,
  "position"     TEXT,
  "phone"        TEXT         NOT NULL,
  "displayOrder" INTEGER      NOT NULL DEFAULT 0,
  "isActive"     BOOLEAN      NOT NULL DEFAULT true,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AppEmergencyContact_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AppEmergencyContact_isActive_displayOrder_idx"
  ON "AppEmergencyContact"("isActive", "displayOrder");
```

### 2.4 Validation (create and update): `name` 2–100 characters; `position` up to 100, `""`/`null` clears it; `phone` 7–20 characters, digits plus `+`, spaces, `-`, brackets only, at least 7 digits; `displayOrder` integer 0–9999. Unknown fields → `VALIDATION_ERROR`.

---

## 3. Public endpoint — `GET /api/v1/emergency-contacts`

No auth. Only `isActive = true`, ordered by `displayOrder`, then `name`.

```json
{
  "success": true,
  "data": {
    "contacts": [
      { "id": "cm…", "name": "Rahul Verma", "position": "Overall coordinator", "phone": "+919800000000" },
      { "id": "cm…", "name": "Medical room", "position": null, "phone": "+911412529000" }
    ]
  }
}
```

The app shows `name`, then `position` when it isn't `null`, and a call button that dials `phone`. With no contacts it shows "Contacts coming soon". Cache headers like `/locations` are fine.

---

## 4. Admin endpoints — `/api/v1/app-admin/emergency-contacts`

Same rules as `/app-admin/locations` (§7A): Bearer token of an account with the App data permission; `401` without a token, `403 FORBIDDEN` without the permission; every change goes to the website's audit log.

| Method & path | What it does |
| :--- | :--- |
| `GET /app-admin/emergency-contacts` | Every contact, hidden ones included, with `displayOrder`, `isActive`, `createdAt`, `updatedAt` |
| `POST /app-admin/emergency-contacts` | `name`, `phone` required; `position`, `displayOrder`, `isActive` optional. `201 { contact }` |
| `PATCH /app-admin/emergency-contacts/{id}` | Change only the fields sent. `200 { contact }` |
| `DELETE /app-admin/emergency-contacts/{id}` | Delete for good (prefer `PATCH { "isActive": false }`). `200 { deleted: true }` |

---

## 5. Acceptance checklist

- [ ] Migration adds only `AppEmergencyContact`; no existing table changes.
- [ ] `GET /emergency-contacts` works signed out, hides inactive rows, keeps the order.
- [ ] Admin endpoints refuse accounts without the App data permission and log every change.
- [ ] Docs and OpenAPI updated; version bumped to `1.21.0`.
- [ ] Deployed to `dev.esummit.ecellmnit.org.in` first, so the app team can test.
