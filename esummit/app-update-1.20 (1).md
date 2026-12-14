# E-Summit ’27 app: what's new in the API (1.18.0 → 1.20.0): entry QR, scanner, and registering on another page

**For:** the app developer, and the AI assistant (e.g. Claude) helping them.
**Date:** December 13, 2026. **API version:** `1.20.0` (1.19.0 + 1.20.0 ship together). **Already live on the testing server**; production follows soon (the organisers will say when).
**Coming from before 1.18.0?** Read [`app-update-1.18.md`](./app-update-1.18.md) first (1.11.0 → 1.18.0, including the organisers' event order).

Four things are new:
1. **Every account has an entry QR.** The **website** makes it; the app only fetches and shows it.
2. **The app gets a Scanner screen** for organisers and volunteers: gate entry, entry to each event, mark someone present by hand, undo, and who's in. It does everything the website scanner (`/scan`) does.
3. **Some events register on another page** (1.20.0, e.g. the Campus Ambassador programme): their Register button opens a link in the browser (§9).
4. **Two screen changes, to match the website** (no API change): the entry QR sits in the corner of the pass card and opens big when tapped; event pages get a **Register now** button near the top (§10).

The full reference is §18 of [`mobile-api-v1.md`](./mobile-api-v1.md) (every field and rule), [`openapi-v1.yaml`](./openapi-v1.yaml) (machine-readable) and §7 / §9C of [`mobile-app-guide.md`](./mobile-app-guide.md) (screens).

> **Note for an AI assistant reading this:** treat this file plus `mobile-api-v1.md` §18 as the source of truth.
> Everything is **additive**: no field was removed or renamed. **The app never makes a QR code** and never decides
> who may enter: the server checks everything. Don't invent fields; if something isn't here, ask the developer.

---

## 0. Basics (unchanged)

| | |
| :--- | :--- |
| Production | `https://esummit.ecellmnit.org.in/api/v1` |
| Testing | `https://dev.esummit.ecellmnit.org.in/api/v1` (same real database as production) |
| Auth | the user's own `Authorization: Bearer <accessToken>` from sign-in. **No API key**; never put a secret in the app. |
| Envelope | `{ "success": true, "data": { … }, "meta": { … } }`; errors `{ "success": false, "error": { "code", "message" } }`. Show `error.message` as it is. |

---

## 1. The entry QR — `GET /users/me/entry-qr`

One QR per account, for the gate **and** every event the person is in. Each team member has their own.

**Accounts created in the app:** just call this endpoint after sign-up / sign-in. The website makes the QR on the
first request and returns the same one every time after that. The app never generates a QR.

```http
GET https://esummit.ecellmnit.org.in/api/v1/users/me/entry-qr
Authorization: Bearer <accessToken>
```
```json
{
  "success": true,
  "data": {
    "text": "ESUMMIT27:Xb3k9QzT…",
    "png": "data:image/png;base64,iVBORw0KGgo…",
    "svg": "<svg xmlns=…>…</svg>"
  }
}
```
- Show `png` as an image: `<Image source={{ uri: data.png }} style={{ width: 260, height: 260 }} />` on a **white** background. (Or draw `text` with a QR library, unchanged.)
- Where: in the corner of the **pass card** at the top of My summit; tapping it opens it big in a pop-up (§10.1).
- **Cache it** (it never changes) so it works offline at the gate. Fetch after sign-in and on pull-to-refresh. Delete it on sign-out.
- Every signed-in account gets one, onboarded or not, with or without a pass.
- **Pass screen:** the gate now scans this entry QR, not the pass QR. On the pass screen show the pass name, days and `passCode`, but **don't** show `qrCodeData` as the QR to scan. `checkIns` stays empty.

---

## 2. Who may scan — `GET /scanner/access`

```json
{ "canScan": true,
  "modes": [
    { "mode": "GATE",  "eventId": null,  "label": "Gate" },
    { "mode": "EVENT", "eventId": "cm…", "label": "Founders' 10", "slug": "esummit27-founders-10", "track": "MAIN" }
  ] }
```
- Call it after sign-in and when My summit opens. **Show an "Open scanner" button only when `canScan` is `true`.**
- Scanners are every E-Summit admin (any role) and volunteers that full admins add on the website (Admin → Scanner access). Everyone else gets `canScan: false` and `modes: []`.
- `modes` fill the **"Scanning for"** dropdown: show "Gate entry", then "Event: <label>". Remember the last choice on the device (if it's no longer in `modes`, fall back to the gate).
- Any scanner endpoint returns `403 NOT_SCANNER` for people without access. Then close the screen and hide the button.

---

## 3. Scanning — `POST /scanner/scan`

```json
{ "mode": "GATE", "code": "<exactly what the camera read>" }
{ "mode": "EVENT", "eventId": "cm…", "code": "<exactly what the camera read>" }
```
A refusal is **not** an error: the answer is `200` with `result: "DENIED"` and a `reason`.
```json
{
  "result": "DENIED",
  "reason": "ALREADY_ENTERED",
  "message": "Already entered today at 10:32 am.",
  "person": { "id": "cm…", "name": "Riya Sharma", "college": "MNIT Jaipur", "photoUrl": null, "email": "ri••••@gmail.com" },
  "entry":  { "id": "cm…", "kind": "GATE", "at": "2027-01-15T05:02:00.000Z", "method": "SCAN", "reason": null, "markedBy": "Asha" },
  "pass":   { "name": "E-Summit pass", "days": ["2027-01-15", "2027-01-16", "2027-01-17"] },
  "team":   null
}
```

**Show:** a big **green "ALLOWED"** or **red "NOT ALLOWED"** card, `message` (ready to show), photo (or first letter),
name, college, masked email (the volunteer compares with their ID), the pass name and days (gate), or
"Team Rocket: 2 of 4 in" from `team` (events). One short vibration/sound for allowed, two for denied.
When `entry.method` is `MANUAL`, also show "Marked by hand by {markedBy}: {reason}".

| Mode | `reason` | Meaning |
| :--- | :--- | :--- |
| both | `UNKNOWN_QR` | Not an E-Summit entry QR. (`person` is `null`.) |
| Gate | `ALREADY_ENTERED` | Already entered today, or on an earlier day with a pass that covers today. |
| Gate | `PASS_NOT_TODAY` | Has a pass, but not for today (the message names its days). |
| Gate | `NO_PASS` | No active E-Summit pass. |
| Event | `ALREADY_IN` | Already scanned in at this event. |
| Event | `NOT_REGISTERED` | Not registered for this event. |
| Event | `NOT_QUALIFIED` | Hasn't qualified for the event's on-campus round. |
| Event | `TEAM_DISQUALIFIED` | Their team is disqualified. |

**The rules (the server applies them; the app only shows the answer):**
- **Gate:** any active E-Summit pass, on the days it's valid (India time). **One scan uses the pass for all its days:** a 3-day pass is scanned once on the first day and is "already entered" on the other days; a day-1 pass works only on day 1. A second scan on a covered day is refused.
- **Events:** registered (alone or in a team) and, for events with rounds, qualified for the on-campus round. Every team member is scanned with their own QR. A second scan is refused.

**Camera loop: do exactly this, or one person gets several results:**
1. Use `expo-camera` (`CameraView`, back camera, `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}`, `onBarcodeScanned`).
2. **Check a QR once while it stays in view.** Check the same QR again only after it has been **out of view for about 3 seconds**. (`onBarcodeScanned` fires many times a second: keep the last code and when it was last seen.)
3. Send **one request at a time**; ignore codes while a request is running.
4. **Don't scan while a reason box (undo / mark) is open**, and when it closes treat the QR still in view as already seen (so an undone entry isn't made again at once).
5. When the mode changes, clear the result and forget the last code.
6. No offline scanning: every scan needs the server. On a network error show "No connection, try again."

Errors: `VALIDATION_ERROR` (event mode without `eventId`), `NOT_FOUND` (event hidden or removed: reload `/scanner/access`), `NOT_SCANNER`, `RATE_LIMIT_EXCEEDED` (240 scans a minute per scanner).

---

## 4. Can't scan? Find the person and mark them present

For emergencies (phone dead, QR won't scan). **Marking by hand skips the rules** and needs a reason; the reason and
the scanner's name are saved and shown to the organisers.

**Search:** `GET /scanner/people?mode=GATE&q=riya` (or `mode=EVENT&eventId=…&q=…`), at least 2 characters, up to 10 results.
A full email address finds any account; part of a name or email searches E-Summit people only.
```json
{ "people": [ { "person": { …as above }, "status": "NO_PASS", "entry": null } ] }
```
`status` at the gate: `ALREADY_ENTERED`, `HAS_PASS_TODAY`, `PASS_NOT_TODAY`, `NO_PASS`. At an event: `ALREADY_IN`,
`CAN_ENTER`, `NOT_REGISTERED`, `NOT_QUALIFIED`, `TEAM_DISQUALIFIED`. Show it as a small label; show **Mark present** when `entry` is `null`.

**Mark:** `POST /scanner/mark`
```json
{ "mode": "GATE", "userId": "<person.id>", "reason": "Phone battery dead, ID checked" }
```
`reason`: 3–300 characters. `201` → `{ "person": {…}, "entry": {…, "method": "MANUAL"} }`: show a green "MARKED IN" card.
At the gate it counts for today. `409 ALREADY_ENTERED` → already in: show `message`.

---

## 5. Undo a wrong entry — `POST /scanner/undo`

```json
{ "kind": "GATE", "id": "<entry.id>", "reason": "Scanned the wrong person" }
```
`kind` and `id` come from any `entry` object (scan result, mark result, search, recent list). `reason`: 3–300 characters.
→ `{ "undone": true }`. The entry is removed (a gate pass can be used again) and the undo is recorded.
`404 NOT_FOUND` = already undone. Show **Undo this entry** on the result card and **Undo** on each recent entry; both ask for the reason first.

---

## 6. Who's in — `GET /scanner/entries`

- Gate: `?mode=GATE` (today, India time) or `&day=2027-01-15`. → `{ "day", "total", "counts": { "byDay": [ { "day", "entered" } ] }, "entries": [...] }`
- Event: `?mode=EVENT&eventId=…` → `{ "event": { "id", "title" }, "total", "counts": { "in", "registered" }, "entries": [...] }`
- Optional `q` (name or email), `page`, `limit` (≤ 100, default 50). Newest first. Each entry: `{ id, kind, at, method, reason, markedBy, person, pass? }`.

On the scanner screen: the count line under the dropdown ("412 entered today" / "37 of 52 registered are in") and the
**last 10 entries** (`limit=10`) with Undo. Refresh after every scan, mark and undo.

---

## 7. Screen layout (same as the website's `/scan`)

1. Header: "E-Summit ’27 · Scanner", the scanner's name, a link back to My summit.
2. **Scanning for** dropdown + count line.
3. Camera square with a frame and "Point the camera at the QR" (or "Checking…", or "Paused while you type a reason"); **Start camera** / **Stop camera**. If the camera permission is refused, explain how to allow it; the search below still works.
4. Result card (§3), with **Undo this entry**.
5. **Can't scan? Find the person ▾** (§4).
6. **Recent** (§6).

---

## 8. Testing (testing server)

Ask an organiser to give your test account **Scanner access** (website: Admin → Scanner access), then:
1. My summit's pass card shows the small entry QR; tapping it opens the big QR; it's the same QR as on the website's My Summit; it still shows offline.
2. "Open scanner" appears only for the scanner account; a normal account doesn't see it (and gets `NOT_SCANNER` if it calls the API).
3. Gate with an account that has no pass → red "No E-Summit pass". (Passes can't be bought yet; once the organisers can issue a test pass valid today → green, then the same QR again → red "already entered".)
4. Event mode with an account registered for that event → green; again → red "already in"; an unregistered account → red.
5. Hold one QR in front of the camera for 10 seconds → exactly one result.
6. Mark present by hand and Undo: both ask for a reason; the entry appears / disappears in Recent and in the website's Admin → Entry.
7. Organiser removes your Scanner access → the button disappears; the scanner screen closes on the next call.

Use only clearly marked test accounts: the testing server uses the real database.

---

## 9. Events that register on another page (1.20.0)

Organisers can now list an event whose registration happens somewhere else (another website or a form), e.g. the **Campus Ambassador** programme. It shows like any event (card, page, description), but registering isn't done here.

- **Event objects** (`GET /events`, `GET /events/{slug}`, `GET /schools`) add `registersElsewhere: boolean`. The link is **not** in them.
- **`GET /events/{slug}/participation`** adds `event.registersElsewhere` and `event.registrationUrl`. `registrationUrl` is set **only** when the user is signed in, has finished onboarding, is `eligible` and `registrationOpen` is `true`; otherwise it's `null`.
- **Action area** (`mobile-app-guide.md` §5.3): the usual checks come first (signed out → "Log in to register"; no profile → "Complete your profile"; `eligible: false` → "This event is only for …"; `registrationOpen: false` → "Registration is closed"). Then, when `registersElsewhere` is `true`, show the text "Registration for this event happens on another page." and one **Register ↗** button that opens `registrationUrl` in the browser (`expo-web-browser` or `Linking.openURL`). No team buttons, no uploads, no Cancel.
- Nothing is recorded here, so `registered` stays `false` and `isRegistered` stays `false`; don't show "You're registered".
- Calling `POST /events/{slug}/register` or the team endpoints for such an event answers `409 REGISTERS_ELSEWHERE` (show `error.message`).
- Never hard-code which events these are; use `registersElsewhere`.

**Test (testing server):** once the organisers list such an event: signed out → "Log in to register"; signed in with a profile → Register ↗ opens the link in the browser; after the organisers close registration → "Registration is closed" and no link.

---

## 10. Screen changes to match the website (no API change)

### 10.1 The entry QR lives on the pass card
At the top of **My summit**, show the user's **pass card** (as on the website): name, school / college / work, "I am a", dates (15–17 Jan 2027) and the pass (until passes are on sale: "Not bought yet"). In the card's bottom corner, a **small copy of the entry QR** (about 64 × 64, on a white tile) is a button:
- **Tap it → a pop-up** (or full-screen sheet) with the QR **big** (240 × 240 or more, white background), the note "Show this QR at the gate and at every event you're in. Everyone in a team is scanned with their own QR. Don't share it.", **Save QR** (optional: saves the PNG to the phone) and **Close**. Tapping outside or the back button also closes it. Turning the screen brightness up while it's open helps the scanners (optional).
- There's **no separate QR card** any more.
- Accessibility: label the small QR "Show my entry QR".

### 10.2 "Register now" near the top of an event page
On a phone the action area (§5.3 of `mobile-app-guide.md`) sits below a long description, so people had to scroll all the way down.
- Right under the title, date and location, show a **Register now** button **only while `registrationOpen` is `true`**.
- Tapping it **scrolls smoothly down to the action area** (e.g. `scrollTo` on the ScrollView with the action area's measured position). It doesn't register by itself; the action area then shows the right thing (Log in, Complete your profile, Register, Create a team, Register ↗ for §9 events…).
- Hide it when registration is closed or not open yet.

**Test:** an open event shows Register now and it scrolls to the action area; a closed event doesn't show it; the small QR on My summit opens the big QR and Close / tap outside / back close it.

