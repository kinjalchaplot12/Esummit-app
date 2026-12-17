# E-Summit ’27 — Mobile API v1: Developer Guide

**For:** the React Native + Expo app team
**Version:** `1.27.0` (December 15, 2026)
**Read with:** [`mobile-app-guide.md`](./mobile-app-guide.md), which describes every screen and flow of the app (what to build); this file is the API contract (how to call it).
**Machine-readable spec:** [`openapi-v1.yaml`](./openapi-v1.yaml) (same contract as this guide)

> **New in 1.27.0 (pending deployment):** `GET /events` and `GET /events/{slug}` add `category` (`FLAGSHIP`, `SPEAKER_SESSION`, `FUN`, or `null`) and `speakerSessionType` (`PANELISTS`, `SPEAKER`, or `null`). Both session types remain in the Speaker Sessions section. Organisers set these in the website event editor.

> [!IMPORTANT]
> **New in 1.25.0 (pending deployment)** — Organisers can show different groups of speakers, sponsors and investors in the app and on the website. Keep using the same endpoints and fields (§6).
>
> **Deployment history (December 4, 2026)**
> Every endpoint is implemented in `website/src/app/api/v1/` and deployed with the website. Production (`esummit.ecellmnit.org.in`) has been live since November 18, 2026. Both servers use the **same real database**, so test with clearly marked test accounts.
>
> **New in 1.24.0:** **Founders' 10 questions.** `GET /events/{slug}/participation` adds `questions` (null on other events or when there are none): `{ items: [{ id, prompt, kind: "SINGLE_CHOICE" | "MULTI_CHOICE" | "TEXT", options: string[], required, answer: { text, options } | null }], complete, canAnswer }`. The solo founder or team leader (`canAnswer`) saves with `PUT /events/{slug}/answers` `{ "answers": [{ "questionId", "text" }` or `{ "questionId", "options": [..] }] }` → `{ questions }` (one answer for SINGLE_CHOICE; options must match exactly; every required question answered, else `VALIDATION_ERROR`; a member gets `NOT_TEAM_LEADER`). Until `complete`, `submission/init` and `submission/link` answer `403 QUESTIONS_REQUIRED`: show the questions form.
>
> **New in 1.23.0:** **emergency contacts** for Profile → Emergency contacts: public `GET /emergency-contacts` (§6.7), changed through `/app-admin/emergency-contacts` with the App data permission (§7A) or on the website (Admin → App data → Emergency contacts).
>
> **New in 1.22.0:** on `GET /contact` each team member has a `level`: `HEAD` (full-size card) or `MANAGER` (smaller card in a row under the heads of the same category) (§17.1).
>
> **New in 1.21.0:** volunteers and organisers can **give a pass at the scanner** (free, or paid outside the app; with an optional promo or Campus Ambassador code) and take back one they gave (§18.8; `canIssuePasses` on `GET /scanner/access`). **Event passes:** an event can need its own pass (today only Genisys, with one **team pass** for the whole team): new scan reasons `NO_EVENT_PASS` and `EVENT_PASS_ONLY` (§18.3). Passes given by hand show up in `GET /users/me/passes` (a team pass on every member's account); an event pass's `validDays` are its event's date(s) when it has no days of its own (§12.6). New error codes `CANNOT_ISSUE_PASSES`, `PASS_SOLD_OUT`, `ALREADY_HAS_PASS`, `PROMO_INVALID`, `ALREADY_TAKEN_BACK`.
>
> **New in 1.20.0:** some events take registrations **on another page** (e.g. the Campus Ambassador programme): `registersElsewhere: true` on the event (§3.1). Signed in and onboarded, `participation.event.registrationUrl` gives the link; the Register button opens it in the browser instead of calling `POST /register` (§5.1). New error code `REGISTERS_ELSEWHERE`.
>
> **New in 1.19.0:** every account has an **entry QR** that the website makes (`GET /users/me/entry-qr`, §18.1: show it on the profile), and the app gets a **scanner screen** for organisers and volunteers: gate entry (checked against the pass) and entry to each event (checked against the registration), mark someone present by hand, undo, and who's in (§18). The pass QR from `GET /users/me/passes` is no longer what's scanned (§12.6).
>
> **New in 1.18.0:** events come in the organisers' order (`GET /events`, §3; `GET /schools` `events`, §5.1): show them in the order returned and don't sort them by date. No field added or removed.
>
> **New in 1.17.0:** contact-page team members have a `category` (`GET /contact`, §17.1): show them grouped under it.
>
> **New in 1.16.0:** investors (`GET /investors`, §6.6: people, like speakers, with this year's and past investors) and past sponsors (`isPast` on `GET /sponsors`, §6.2). Each group is switched on or off by the organisers, like speakers.
>
> **New in 1.15.0:** round dates only for the round the user is in: before registering only round 1 has dates, and a later round's dates arrive once the user qualifies for it; rounds already passed aren't shown (§5.1).
>
> **New in 1.14.0:** campus locations for the Map tab (`GET /locations`, §6.5), and **app-only data**: tables that exist only for the app, which the app team may change from its own small panel with the **App data permission** (`/app-admin/...`, §7A; full guide: [`app-data-guide.md`](./app-data-guide.md)).
>
> **New in 1.11.0:** the Influencer Summit (§16): an event with the special feature `INFLUENCER_SUMMIT`. **Registering for it is applying as a creator** (`POST /events/{slug}/register` with an `influencer` object, §16.6), and every participant votes for one creator in each category; share links; results once the organisers publish them. Account deletion also removes the person's Influencer Summit data (§4.4).
>
> **New in 1.10.0:** Sign in with Apple on iPhone **and** Android (§2.12; `hasApple` on the profile), and account deletion (§4.4: `GET` / `POST /users/me/delete`), which the App Store and Google Play require.
>
> **New in 1.9.0:** email + password accounts exactly like the website: sign up, verify email, log in, forgot / reset password, and set or change a password while signed in (§2.7–2.11); `hasPassword` / `hasGoogle` on the profile; event documents, card image and `feature` on events (§3).
>
> **New in 1.8.0:** startups, organising team, pass catalog, my passes (QR), hostel bed (§12), notifications (§13) and Campus Ambassadors (§14). §15 maps every app screen to its endpoints.
>
> **Two decisions by the organisers shape the app:**
> 1. **The app never sells passes.** It shows passes and QR codes; "Buy" opens the website (§12).
> 2. **The app has no admin panel for organisers.** Organisers manage everything on the website (`/admin`); the app only reads and shows it. Don't build admin screens (§7). **Exceptions:** the app-only tables (today: campus locations) may be changed from the app team's own small panel, by accounts with the App data permission (§7A, since 1.14.0); and **the scanner** for organisers and volunteers (§18, since 1.19.0).

---

## 1. Basics

| | |
| :--- | :--- |
| **Base URL (production, live)** | `https://esummit.ecellmnit.org.in/api/v1` |
| **Base URL (testing, live)** | `https://dev.esummit.ecellmnit.org.in/api/v1`: the next version, before it reaches production. It uses the **same database** as production, so anything you create there is real. Use clearly marked test accounts. |
| **Base URL (local)** | `http://localhost:3000/api/v1` |
| **Format** | JSON request and response bodies (`Content-Type: application/json`) |
| **Auth** | `Authorization: Bearer <accessToken>` on protected endpoints |
| **Dates** | ISO-8601 UTC strings, e.g. `"2026-11-02T10:00:00.000Z"` |
| **IDs** | Opaque strings (cuid). Don't parse them. |

The API is served by the same Next.js app as the website and shares its database and rules. A user's team created in the app appears on the website (`/schools`) and vice versa.

### 1.1 Response envelope

Success (`2xx`):
```json
{ "success": true, "data": { }, "meta": { "timestamp": "2026-10-30T12:00:00.000Z" } }
```

Error (`4xx`/`5xx`):
```json
{
  "success": false,
  "error": { "code": "TEAM_FULL", "message": "This team is already full (4 members).", "details": {} },
  "meta": { "timestamp": "2026-10-30T12:00:00.000Z" }
}
```

- **Branch on `error.code`, not on the HTTP status.** The full list is in §9.
- **`error.message` is safe to show to the user as is.**
- For `VALIDATION_ERROR`, `details.issues` lists each problem: `[{ "path": "phoneNumber", "message": "Contact number contains invalid characters" }]`.
- `429` (`RATE_LIMIT_EXCEEDED`): the sign-in endpoints (§2) include a `Retry-After` header in seconds. Other endpoints may not; if it's missing, ask the user to wait a minute before trying again.

---

## 2. Authentication

**One account works everywhere.** The app and the website share the same users, passwords, Google sign-in, teams, registrations and passes. An account made in the app signs in on the website with the same email and password, and the other way round.

**What the app offers (the same as the website):**

| On the sign-in screens | Endpoint | Section |
| :--- | :--- | :--- |
| Continue with Google (sign up or log in) | `POST /auth/google` | 2.3 |
| Continue with Apple (sign up or log in; iPhone and Android, **app only**) | `POST /auth/apple` | 2.12 |
| Create an account with email + password | `POST /auth/register` | 2.7 |
| Verify the email (link in the email) / resend the link | website page, `POST /auth/verify-email`, `POST /auth/resend-verification` | 2.8 |
| Log in with email + password | `POST /auth/login` | 2.9 |
| Forgot password → reset | `POST /auth/forgot-password`, website page or `POST /auth/reset-password` | 2.10 |
| Set a password (Google users) / change password, while signed in | `POST /users/me/password` | 2.11 |
| Stay signed in / sign out | `POST /auth/token/refresh`, `POST /auth/logout` | 2.5–2.6 |

The email-code sign-in (§2.4) still works but **is not shown in the app**, because the website doesn't have it. Don't build screens for it.

### 2.1 Tokens

| Token | Lifetime | Use |
| :--- | :--- | :--- |
| `accessToken` (JWT) | 15 minutes (`expiresIn: 900`) | Send as `Authorization: Bearer …` |
| `refreshToken` (`rf_…`, opaque) | 30 days | Only sent to `/auth/token/refresh` and `/auth/logout` |

Every sign-in returns this `tokens` object:
```json
{ "accessToken": "eyJhbGciOiJIUzI1NiIs…", "expiresIn": 900, "tokenType": "Bearer", "refreshToken": "rf_Qm9…(43 chars)" }
```

**Rules for the app:**
1. Store both tokens in `expo-secure-store`, never in `AsyncStorage`.
2. **Refresh tokens are single-use.** Each refresh returns a new pair, and the old refresh token stops working. Save the new pair before doing anything else.
3. **Only one refresh at a time.** If several requests get `TOKEN_EXPIRED` together, run a single refresh and make the other requests wait for it. A second parallel refresh with the same token fails with `INVALID_TOKEN`.
4. On `401 TOKEN_EXPIRED`: refresh once, then retry the original request.
5. On `401 INVALID_TOKEN` or `UNAUTHORIZED` (or when the refresh itself fails): clear the stored tokens and send the user to sign-in. Sessions can be revoked on the server, for example after a password reset on the website.
6. Public endpoints also accept a token, which personalises results such as `isRegistered` and `team`. **If you send a token, it must be valid.** An expired or revoked token gets a `401` even on public endpoints, so refresh it or drop it.

### 2.2 The `user` object (returned by sign-in)
```json
{
  "id": "cm2u12345000008l0h9abcdef",
  "name": "Asha Verma",
  "email": "asha@example.com",
  "profilePhotoUrl": "https://lh3.googleusercontent.com/a/…",
  "role": "STUDENT",
  "onboardingCompleted": false
}
```
If `onboardingCompleted` is `false`, show the onboarding form (§4.2) before any registration or team action.

### 2.3 Google Sign-In — `POST /auth/google`
Public. Get a Google **ID token** on the device, e.g. `@react-native-google-signin/google-signin` with `webClientId` set to E-Summit's **web OAuth client ID** (ask the organisers for it). Then send:
```json
{ "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6…" }
```
`200` → `data: { "user": { …§2.2 }, "tokens": { …§2.1 } }`

The server checks Google's signature, the issuer, the expiry and that Google has verified the email. The ID token's audience must be the web client ID, or an Android/iOS client ID that the organisers have added to the server's `GOOGLE_ALLOWED_CLIENT_IDS`. If an account with the same email already exists (from website sign-up or Google sign-in), it is linked; otherwise a new account is created.
Errors: `INVALID_TOKEN` (the token could not be verified), `VALIDATION_ERROR`, `RATE_LIMIT_EXCEEDED`.

### 2.4 Email code sign-in (not shown in the app)

> Kept for compatibility. **The app does not offer this**: it uses email + password (§2.7–2.10) and Google, like the website.


**Step 1 — `POST /auth/otp/send`** (public)
```json
{ "email": "asha@example.com" }
```
`200` → `data: { "message": "If the email is valid, a 6-digit verification code has been dispatched.", "expiresInSeconds": 300, "resendAfterSeconds": 60 }`

The response is always the same, whether or not an email was sent, so it doesn't reveal which emails have accounts. Within 60 s of the last code, no new email is sent. Only the newest code is valid.

**Step 2 — `POST /auth/otp/verify`** (public)
```json
{ "email": "asha@example.com", "otp": "492817" }
```
`200` → `data: { "user": { …§2.2 }, "tokens": { …§2.1 } }`
Errors: `OTP_INVALID` (wrong or expired code, or more than 5 wrong attempts on the same code; the user then needs a new code), `VALIDATION_ERROR`, `RATE_LIMIT_EXCEEDED`.

Verifying a code also marks the email as verified, so the same account works on the website with Google sign-in or a password reset.

### 2.5 Refresh — `POST /auth/token/refresh`
Public.
```json
{ "refreshToken": "rf_…" }
```
`200` → `data: { "accessToken": "…", "expiresIn": 900, "tokenType": "Bearer", "refreshToken": "rf_…new" }` (no `user` field)
Errors: `INVALID_TOKEN` (expired, revoked or already used: sign in again), `VALIDATION_ERROR`.

### 2.6 Logout — `POST /auth/logout`
Bearer required. The body is optional:
```json
{ "refreshToken": "rf_…" }
```
`200` → `data: { "message": "Successfully logged out. Session invalidated." }`
This revokes the device's session on the server. If the access token has already expired, refresh first, or just delete the tokens locally; an unused session expires by itself after 30 days.

### 2.7 Sign up — `POST /auth/register`
Public. The same form and rules as the website's "Create account".
```json
{ "name": "Aarav Sharma", "email": "aarav@example.com", "password": "Startup2027", "confirmPassword": "Startup2027", "referralCode": "RAHUL27" }
```
| Field | Rules |
| :--- | :--- |
| `name` | required, 2–100 chars (full name; onboarding later asks first and last name) |
| `email` | required, valid email; trimmed and lower-cased by the server |
| `password` | **8–100 chars, at least one lowercase letter, one uppercase letter and one number** |
| `confirmPassword` | must equal `password` (error path `confirmPassword`: "Passwords do not match") |
| `referralCode` | optional, ≤ 30 chars, case doesn't matter: a Campus Ambassador's code. Unknown code → `400 VALIDATION_ERROR` "That referral code doesn't exist. Check it, or leave the box empty." and **nothing is created**. |

`201` → `{ "email": "aarav@example.com", "message": "Account created successfully. Please check your email to verify your account before logging in." }`
**No tokens are returned.** The account is created **unverified** and a verification email is sent (link valid 24 hours). Show a "Check your email" screen (§2.8), then the log-in screen.
Errors: `VALIDATION_ERROR` (`details.issues[].path` is `name`, `email`, `password`, `confirmPassword` or `referralCode`), `EMAIL_IN_USE` (409: "An account with this email already exists. Please sign in or use password reset." → offer Log in, Continue with Google and Forgot password), `RATE_LIMIT_EXCEEDED` (5 sign-ups per 10 min per network).

Show the password rules live under the field (8+ characters, a lowercase letter, an uppercase letter, a number) and a "Passwords match" tick, as the website does. Show "By signing up you agree to our privacy notice" with a link to `https://esummit.ecellmnit.org.in/privacy`.

### 2.8 Verify the email
The email (from **E-Summit MNIT Jaipur**) has a button that opens **`https://esummit.ecellmnit.org.in/auth/verify-email?token=…&email=…`** on the website, which verifies the account and says "You can now log in". The user then comes back to the app and logs in. **This works without any deep-link setup.**

"Check your email" screen: show the address, "Open your email app", "Resend the link", and "I've verified → Log in".

**Resend — `POST /auth/resend-verification`** (public) `{ "email": "aarav@example.com" }` → `200 { "message": "If an unverified account with this email exists, a new verification link has been sent to your inbox." }`. The answer is always the same (it never reveals whether the account exists). Older links stop working. Limit: 3 per 15 min per email and network.

**Optional: verify inside the app — `POST /auth/verify-email`** `{ "token": "…", "email": "…" }`. Only if you set up universal links / app links for `/auth/verify-email` (needs files on the website; ask the organisers first). `200 { "alreadyVerified": false, "message": "Email verified successfully! You can now log in." }`; opening it again → `alreadyVerified: true`. Invalid or expired → `400 LINK_INVALID`. Verifying does **not** sign the user in.

### 2.9 Log in — `POST /auth/login`
Public.
```json
{ "email": "aarav@example.com", "password": "Startup2027" }
```
`200` → `data: { "user": { …§2.2 }, "tokens": { …§2.1 } }` (the same as Google sign-in). If `user.onboardingCompleted` is `false`, open onboarding (§4.2) next.
| Error | When | Show |
| :--- | :--- | :--- |
| `INVALID_CREDENTIALS` (401) | wrong password, no such account, or the account has no password yet (made with Google) | "Invalid email or password." + "Forgot password?" + "Continue with Google" |
| `EMAIL_NOT_VERIFIED` (403) | right password, email not verified | the message + a **"Resend the link"** button (§2.8) |
| `RATE_LIMIT_EXCEEDED` (429) | 10 tries per email or 30 per network in 15 minutes (shared with the website) | "Too many sign-in attempts. Please wait 15 minutes and try again." (`Retry-After` header in seconds) |
| `VALIDATION_ERROR` (400) | empty password or invalid email | the message |

### 2.10 Forgot / reset password
**1. Request — `POST /auth/forgot-password`** (public) `{ "email": "aarav@example.com" }` → `200 { "message": "If an account with that email exists, a password reset link has been sent to your inbox." }` (always the same answer). The link is valid **1 hour**; asking again cancels older links. Limit: 3 per 15 min per email and network. This also works for Google-only accounts: it gives them a password.

**2. Reset.** The email's button opens **`https://esummit.ecellmnit.org.in/auth/reset-password?token=…&email=…`** on the website, where the user types the new password. They then log in in the app with it. **No deep links needed.**

**Optional: reset inside the app — `POST /auth/reset-password`** (only with universal links / app links for `/auth/reset-password`):
```json
{ "token": "…", "email": "aarav@example.com", "newPassword": "Founder2027", "confirmPassword": "Founder2027" }
```
`200 { "message": "Password has been reset successfully. You can now log in with your new password." }`. Same password rules as §2.7. Invalid, used or expired link → `400 LINK_INVALID`. Limit: 5 per 15 min per network.

**After any reset, every session is signed out** (website and all app devices) and the email counts as verified. A "Your password was changed" email is sent.

### 2.11 Set or change the password (signed in) — `POST /users/me/password`
Bearer token required. Use `hasPassword` from `GET /users/me` (§4.1) to choose the screen:
- `hasPassword: false` (signed up with Google): **"Set a password"**: `{ "newPassword": "…", "confirmPassword": "…" }`. After this the user can also log in with email + password, in the app and on the website.
- `hasPassword: true`: **"Change password"**: `{ "currentPassword": "…", "newPassword": "…", "confirmPassword": "…" }`.

`200` → `{ "changed": true | false, "hasPassword": true, "message": "…" }` (`changed: false` = a first password was set). **This device stays signed in; every other session (website and other devices) is signed out.** A "Your password was changed" email is sent.
Errors: `WRONG_PASSWORD` (400: current password missing or incorrect), `VALIDATION_ERROR` (rules as §2.7; paths `newPassword`, `confirmPassword`), `EMAIL_NOT_VERIFIED` (403, rare: an unverified account without a password), `RATE_LIMIT_EXCEEDED` (5 per 15 min).

### 2.12 Sign in with Apple — `POST /auth/apple` (since 1.10.0)
Public. **App only** (the website doesn't offer Apple). Apple requires it on iPhone because the app offers Google; the app shows it on **Android too**, so both apps have the same buttons. One Apple ID = one account on both phones.

**Getting the token on the device**
- **iPhone:** native Sign in with Apple. With React Native, `@invertase/react-native-apple-authentication` (works on iPhone and Android) or `expo-apple-authentication` (**iPhone only**). Ask for the **email** and **full name** scopes.
- **Android:** Apple has no native Android SDK: the library opens Apple's sign-in page in a browser window (`appleAuthAndroid` in the invertase library). It needs the organisers' **Services ID** as `clientId` and a **redirect URI** on the website; ask the organisers for both. Use `responseType: ALL` so you get the `id_token`.
- Generate a random **nonce** for each sign-in and pass it to Apple (the libraries hash it for you); send the **raw** nonce to the server.

```json
{ "identityToken": "eyJraWQiOi…", "nonce": "raw-random-string", "firstName": "Asha", "lastName": "Verma" }
```
- `identityToken` (required): the JWT Apple returns.
- `nonce` (recommended): the raw nonce; the server accepts the token's nonce as given or as its SHA-256.
- `firstName`, `lastName` (optional, ≤ 50): **Apple shares the name only on the very first sign-in**: send it then. Without it the account is named "E-Summit participant" until onboarding asks for the name.

`200` → `data: { "user": { …§2.2 }, "tokens": { …§2.1 } }` (the same as Google). Then onboarding if `onboardingCompleted` is `false`.

Rules (the same as Google): the token's signature, issuer, expiry and audience (the iOS bundle ID or the Services ID) are checked. If the Apple ID is already linked, that account signs in. Otherwise an account with the same email is linked, or a new verified account is created.
**"Hide my email":** the user may share a private relay address (`…@privaterelay.appleid.com`). That's normal: it becomes the account's email, and our emails reach it once the organisers have registered our sending domain with Apple. Such an account is separate from any website account under the person's real email.
Errors: `INVALID_TOKEN` (401: couldn't verify, or Apple didn't share an email for a new account: ask to try again), `SERVICE_UNAVAILABLE` (503: Apple sign-in isn't switched on on this server yet: hide the button), `VALIDATION_ERROR`, `RATE_LIMIT_EXCEEDED` (20 per 15 min per network).

---

## 3. Events

### 3.1 The event object
```json
{
  "id": "cm2evt111000008l0h9abcdef",
  "title": "Schools Track",
  "slug": "esummit27-schools",
  "description": "Plain text with line breaks (\\n). Render with line breaks preserved.",
  "date": "2027-01-15T09:00:00.000Z",
  "dateTba": false,
  "endsAt": "2027-01-15T12:30:00.000Z",
  "location": "MNIT Jaipur",
  "bannerImageUrl": "https://…/banner.jpg",
  "cardImageUrl": "https://…/card.jpg",
  "registrationEnabled": true,
  "registrationStatus": "OPEN",
  "registrationOpensAt": null,
  "registrationClosesAt": null,
  "capacity": null,
  "registeredCount": 142,
  "isRegistered": false,
  "registrationOpen": true,
  "registrationMode": "TEAM_ONLY",
  "minTeamSize": 1,
  "maxTeamSize": 4,
  "requiresSubmission": false,
  "submissionDeadline": null,
  "eligibleProfessions": [],
  "track": "SCHOOLS",
  "category": null,
  "speakerSessionType": null,
  "feature": "NONE",
  "registersElsewhere": false
}
```
- **`registersElsewhere` (since 1.20.0): `true` when people register on another page** (another website or a form, e.g. the Campus Ambassador programme), not here. Show the event as usual, but the Register button opens `participation.event.registrationUrl` in the browser (§5.1); don't call `POST /events/{slug}/register` or the team endpoints (they answer `409 REGISTERS_ELSEWHERE`). The user must be signed in and onboarded first, and it follows `registrationOpen` and `eligibleProfessions` like any event. The link is never in the public event object.
- **`description` uses simple formatting (since 1.9.0 documented; the website has used it since December 2026).** Render it, don't show the marks:
  - a line starting with `# `, `## ` or `### ` is a heading (large, medium, small)
  - a line starting with `- `, `* ` or `• ` is a bullet; `1. ` or `1) ` a numbered item (consecutive lines form one list)
  - `**bold**`, `*italic*` or `_italic_`
  - `[link text](https://…)` and bare `https://…` addresses are links; open only `http(s)://` and `mailto:` links (in the browser)
  - a blank line starts a new paragraph; a single line break stays a line break
  - Never render it as HTML. A Markdown renderer limited to these marks is fine (e.g. `react-native-markdown-display` with images and HTML turned off). For one-line previews (cards, notifications), strip the marks.
- `bannerImageUrl`: the wide image for the event page; `cardImageUrl`: the image for list cards. Either can be `null` (use the other, then a plain colour).
- `feature` (since 1.9.0): a special behaviour the organisers switched on: `NONE`, `FOUNDERS10_STARTUP_DETAILS` (Founders' 10: startup details on registration, §3.4) `GENISYS_TEAM_PASS` (Genisys: teams that reach the on-campus round get the per-team Genisys pass, §12.5) or `INFLUENCER_SUMMIT` (since 1.11.0: registering = applying as a creator, plus a Vote button, §16.6). Use it instead of matching slugs or titles. At most one event is `INFLUENCER_SUMMIT`, and it is always individual-only.
- `category` (since 1.27.0): `FLAGSHIP`, `SPEAKER_SESSION`, `FUN`, or `null` (other events). Group the Events screen into Flagship events, Speaker Sessions, Fun events and Other events. Keep the API order within each group.
- `speakerSessionType` (since 1.27.0): `PANELISTS`, `SPEAKER`, or `null`. Use it only inside Speaker Sessions for an optional panelist/speaker label or subgroup; `null` means the organiser has not tagged it yet.
- `date` is when the event starts; `endsAt` is when it ends, or `null` if organisers haven't set it. Build the schedule (agenda) from `GET /events`, grouped by day of `date`.
- **`dateTba: true` means the date isn't announced yet.** Show "Coming soon" (or "Date to be announced") and **ignore `date` and `endsAt`**: `date` then holds a placeholder far in the future (so these events sort last) and `endsAt` is `null`. Leave such events out of the schedule.
- **Use `registrationOpen` to decide whether to show the register or team buttons.** The server already combines `registrationEnabled`, `registrationStatus` and the open/close dates into it.
- `registrationMode`: `INDIVIDUAL_ONLY` → use §3.4. `TEAM_ONLY` → use the team endpoints (§5). `INDIVIDUAL_OR_TEAM` → either.
- `capacity: null` means unlimited. `submissionDeadline: null` means submissions stay open.
- `requiresSubmission` (since 1.4.1): `true` when teams upload a PPT/PPTX/PDF for this event (set by organisers). When `false`, hide the whole upload section; uploads are rejected with `SUBMISSION_CLOSED`.
- `isRegistered` is `true` only when you send a Bearer token and the user is registered (individually or in a team).
- All content is managed by organisers in the admin panel, so never hard-code event text.
- `eligibleProfessions`: array of `Profession` values (§4.2) allowed to register. An empty array `[]` means the event is open to everyone.
- `track` (since 1.4.0): which part of the site the event belongs to, set by organisers. `MAIN` = main E-Summit, `SCHOOLS` = School Track, `BOTH` = both. See §6.0 for the `track` filter.

### 3.2 List events — `GET /events`
Public; send a Bearer token if you have one. Query parameters: `status` (`NOT_STARTED` | `OPEN` | `CLOSED`, optional), `track` (`main` | `schools`, optional, since 1.4.0, see §6.0), `page` (default 1), `limit` (1–50, default 20).
`200` →
```json
{
  "events": [ { …§3.1 } ],
  "pagination": { "page": 1, "limit": 20, "totalItems": 1, "totalPages": 1, "hasNextPage": false }
}
```
In the **organisers' order** (since 1.18.0: they arrange events in the admin panel; events they haven't placed follow by `date`, earliest first). **Show them in the order returned; don't sort by date.** Only E-Summit events are returned, never hidden ones (organisers can hide an event; it then returns `NOT_FOUND` everywhere, including `GET /events/{slug}` and the registration and team endpoints).

### 3.3 One event — `GET /events/{slug}`
Public; send a Bearer token if you have one. `200` → the event object (§3.1) **plus `documents`** (since 1.9.0): the event's public files (rules, problem statements), in the organisers' order, as on the website's event page:
```json
"documents": [ { "id": "cm…", "title": "Rulebook", "fileName": "genisys-rules.pdf", "sizeBytes": 245760, "url": "https://drive.google.com/file/d/…/view" } ]
```
Show them as a "Documents" list (title, size); tapping opens `url` in the browser. Hide the section when the list is empty. `GET /events` doesn't include documents.
Error: `NOT_FOUND`.

### 3.4 Register (individual events) — `POST /events/{slug}/register`
Bearer token required, and onboarding must be complete. No body, except for **Founders' 10** (`participation.event.asksStartupDetails: true`, since 1.6.0), which needs the entry's startup details:
```json
{ "startup": { "companyName": "Acme Labs Private Limited", "startupName": "Acme", "cin": "U72900RJ2024PTC012345", "privateLimited": true } }
```
`companyName` and `startupName`: 2–200 characters. `cin`: the company's 21-character CIN; it must be a private limited company's (company type `PTC` at characters 13–15), so a Section 8 (`NPL`) or public company CIN is rejected with `VALIDATION_ERROR`. `privateLimited` must be `true` (the founder ticks "My company is a Private Limited company and is not registered under Section 8"). Show these fields only when `asksStartupDetails` is `true`.

**Influencer Summit** (`feature: "INFLUENCER_SUMMIT"`, since 1.11.0): registering **is** the creator application, so the body is `{ "influencer": { … } }` with the fields in §16.6. Without it the server answers `INFLUENCER_DETAILS_REQUIRED`.
`201` →
```json
{
  "registration": { "id": "cm2reg…", "eventId": "cm2evt…", "userId": "cm2u…", "registeredAt": "2026-10-24T12:05:00.000Z" },
  "event": { "title": "Hackathon 2027", "slug": "hackathon-2027" }
}
```
Errors: `ONBOARDING_REQUIRED`, `NOT_FOUND`, `REGISTERS_ELSEWHERE` (since 1.20.0: the event registers on another page, §3.1), `TEAM_REGISTRATION_REQUIRED` (team-only event: use §5), `REGISTRATION_CLOSED`, `ALREADY_REGISTERED`, `EVENT_FULL`, `RATE_LIMIT_EXCEEDED`, `NOT_ELIGIBLE`, for Founders' 10 `STARTUP_DETAILS_REQUIRED`, `STARTUP_ALREADY_REGISTERED` (that CIN already entered), `VALIDATION_ERROR` (bad CIN or fields), and for the Influencer Summit `INFLUENCER_DETAILS_REQUIRED`, `ALREADY_APPLIED`, `VALIDATION_ERROR` (§16.6).

**Cancelling** an individual registration: `DELETE /events/{slug}/register` (§12.2).

### 3.5 My registration — `GET /events/{slug}/registration`
Bearer token required.
`200` → `{ "isRegistered": true, "registration": { "id": "cm2reg…", "registeredAt": "…", "teamId": "cm…", "teamRole": "LEADER" } }`
`registration` is `null` when the user isn't registered. `teamId` and `teamRole` are `null` for individual registrations.

---

## 4. Profile & onboarding

### 4.1 My profile — `GET /users/me`
Bearer token required.
```json
{
  "id": "cm2u…", "name": "Asha Verma", "email": "asha@example.com", "emailVerified": "2026-10-24T11:45:00.000Z",
  "role": "STUDENT", "firstName": "Asha", "lastName": "Verma", "phoneNumber": "+91 98765 43210",
  "country": "India", "pincode": "302017", "profession": "SCHOOL_STUDENT", "instituteName": "DPS Jaipur",
  "referredBy": null, "referralCode": null, "profilePhotoUrl": null, "onboardingCompleted": true,
  "hasPassword": true, "hasGoogle": false, "hasApple": false,
  "createdAt": "2026-10-10T08:00:00.000Z", "updatedAt": "2026-10-24T11:45:00.000Z"
}
```
Gender is never collected or returned here. `hasPassword` (since 1.9.0): the account has a password (shows "Change password"; `false` → "Set a password", §2.11). `hasGoogle`: Google sign-in is linked. `hasApple` (since 1.10.0): Sign in with Apple is linked (needed for account deletion, §4.4). The email can't be changed. `referralCode` (since 1.7.0): the Campus Ambassador code the user signed up with, or `null` (see §4.3).

### 4.2 Onboarding form — `GET /users/me/onboarding`
Bearer token required. Returns the saved answers and the form options, so the app matches the website exactly:
```json
{
  "profile": { "id": "…", "email": "…", "name": "…", "firstName": null, "lastName": null, "phoneNumber": null, "country": null,
               "pincode": null, "profession": null, "instituteName": null, "referredBy": null, "referralCode": null,
               "onboardingCompleted": false },
  "form": {
    "professions": [
      { "value": "COLLEGE_STUDENT", "label": "College Student", "instituteLabel": "College / Institute Name" },
      { "value": "SCHOOL_STUDENT", "label": "School Student", "instituteLabel": "School Name" },
      { "value": "PROFESSIONAL", "label": "Professional", "instituteLabel": "Company / Organization Name" },
      { "value": "ENTREPRENEUR", "label": "Entrepreneur", "instituteLabel": "Startup / Company Name" },
      { "value": "OTHER", "label": "Other", "instituteLabel": "Organization / Institute Name" }
    ],
    "guardianConsentText": "I confirm that I have permission from my parent/guardian or teacher to register for E-Summit ’27 and to share these details."
  }
}
```
Use `instituteLabel` as the label of the institute field for the chosen profession.

### 4.3 Save onboarding / edit profile — `POST /users/me/onboarding`
Bearer token required. **The same call is the "Edit profile" screen**: load the saved answers with §4.2, let the user change them, and send the whole form again (the website's profile page does the same). `name` is set to "firstName lastName". The email, profile photo (from Google) and the referral code once set can't be changed here.
```json
{
  "firstName": "Asha", "lastName": "Verma", "phoneNumber": "+91 98765 43210", "country": "India", "pincode": "302017",
  "profession": "SCHOOL_STUDENT", "instituteName": "DPS Jaipur", "referralCode": "RAHUL27", "guardianConsent": true
}
```
| Field | Rules |
| :--- | :--- |
| `firstName`, `lastName` | required, 1–50 chars |
| `phoneNumber` | required, 7–20 chars, digits, spaces and `+ - ( )` only |
| `country` | required |
| `pincode` | required, 3–12 chars |
| `profession` | one of the `form.professions` values |
| `instituteName` | required, 2–120 chars |
| `referralCode` | optional (since 1.7.0), ≤ 30 chars (`""` allowed), case-insensitive. A Campus Ambassador's code. **Show it as an optional "Referral code" field** on the sign-up / onboarding screen. Credited only once: if `profile.referralCode` is already set, show it read-only and don't send it. An unknown code (or the user's own) → `400 VALIDATION_ERROR` "That referral code doesn't exist…" (nothing is saved). |
| `referredBy` | optional, ≤ 80 chars (`""` allowed). Older free-text field; new builds send `referralCode` instead. |
| `guardianConsent` | **must be `true` when `profession` is `SCHOOL_STUDENT`**: show `guardianConsentText` as an unticked checkbox the user has to tick |

`200` → `{ "profile": { …same shape as 4.2 profile, onboardingCompleted: true } }`
Errors: `VALIDATION_ERROR` (see `details.issues[].path`), `RATE_LIMIT_EXCEEDED`.

### 4.4 Delete the account — `GET` / `POST /users/me/delete` (since 1.10.0)
Required by the App Store and Google Play. The same rules as the website's `/account/delete` page (also the web link for Google Play's Data safety form: `https://esummit.ecellmnit.org.in/account/delete`).

**What deleting does:**
- Every E-Summit registration is removed. **In a team, the person leaves it automatically:** a leader hands the team to the member who joined first (the team's submissions stay with the team), a member simply leaves, and a team left with nobody is deleted with its uploads. Teammates get a notification.
- Their own uploads (solo entries, and teams that end up empty), Campus Ambassador record and referrals, Influencer Summit application and votes (since 1.11.0; votes others gave them go too), notifications, sign-ins (**every device and the website**) are deleted.
- The login itself is shared with the E-Cell MNIT website. It is deleted too, **unless** the person also has E-Cell data; then it is kept for E-Cell (`loginDeleted: false`).
- **Refused** for E-Summit organisers (admins, event leads, CA managers) and anyone with passes, orders or a hostel booking: show the message (they contact the team).
- A confirmation email is sent.

**1. Preview — `GET /users/me/delete`** (Bearer). Changes nothing:
```json
{
  "canDelete": true,
  "blockers": [],
  "keepsLogin": false,
  "registrations": 2,
  "teams": [ { "event": "Genisys", "team": "Rocket", "outcome": "HAND_OVER", "newLeader": "Riya Shah" } ],
  "filesDeleted": 1,
  "isAmbassador": false,
  "isInfluencer": false,
  "influencerVotes": 3,
  "needsPassword": true,
  "hasApple": false
}
```
`isInfluencer` (since 1.11.0): they applied to the Influencer Summit; show "Your Influencer Summit application, voting link and the votes you received will be deleted." `influencerVotes`: Influencer Summit votes they cast (deleted). `outcome`: `LEAVE` (removed from the team), `HAND_OVER` (leader; `newLeader` takes over), `DELETE_TEAM` (nobody else in it). `blockers[]`: `{ code: "ORGANISER" | "HAS_PASSES", message }`; when `canDelete` is `false`, show the messages and no Delete button.

**2. Delete — `POST /users/me/delete`** (Bearer):
```json
{ "confirm": "DELETE", "password": "…", "appleAuthorizationCode": "…" }
```
- `confirm`: exactly `DELETE` (the user types it).
- `password`: required when `needsPassword` is `true`.
- `appleAuthorizationCode`: when `hasApple` is `true`, ask the user to sign in with Apple once more on this screen and send the fresh **authorization code**; the server uses it to revoke the app's Apple link (Apple's rule). Deletion still works without it.

`200` → `{ "deleted": true, "loginDeleted": true, "message": "Your account has been deleted." }`. **All sessions are gone, including this one:** delete the stored tokens and cached data, then go to the welcome screen. Don't call `/auth/logout` afterwards.
Errors: `VALIDATION_ERROR` (no `DELETE`), `WRONG_PASSWORD` (400), `ACCOUNT_LOCKED` (409: organiser or passes; show the message), `RATE_LIMIT_EXCEEDED` (5 per hour).

---

## 5. Schools Track (team events)

The Schools Track can have **several events** (e.g. a pitch contest and a bazaar), the same events and teams that the website shows at `/schools/events`. Since 1.4.0, every E-Summit event with `track` `SCHOOLS` or `BOTH` belongs to it (organisers choose this in the admin panel; existing School Track events were set to `SCHOOLS`). Each event has its own registration and teams. Admins set the team size per event (`minTeamSize`–`maxTeamSize`, currently 1–4). **A user can be in only one team per event.** All write endpoints need a Bearer token and a completed onboarding (otherwise `ONBOARDING_REQUIRED`).

### 5.1 Schools Track screen — `GET /schools`
Public; send a Bearer token if you have one. One call returns everything the screen needs.

**Not yet announced** (no Schools Track event exists yet): `{ "announced": false, "event": null, "participation": null, "events": [] }` → show "Details will be announced soon".

**`events` (since 1.3.3)** lists **every** Schools Track event, in the organisers' order (since 1.18.0; events they haven't placed follow soonest first, `dateTba` events last). Each item is `{ "event": {…§3.1}, "participation": {…same shape as below} }`. Show one card/section per item. The top-level `event` and `participation` repeat the main event (slug `esummit27-schools`, otherwise the first item) so older app builds keep working; new builds should use `events`.

**Announced:**
```json
{
  "announced": true,
  "signedIn": true,
  "onboardingCompleted": true,
  "event": { …§3.1 },
  "events": [ { "event": { …§3.1 }, "participation": { …as below } }, … ],
  "participation": {
    "eligible": true,
    "registered": true,
    "event": {
      "slug": "esummit27-schools", "title": "Schools Track",
      "registrationOpen": true, "registrationMode": "TEAM_ONLY", "minTeamSize": 1, "maxTeamSize": 4,
      "requiresSubmission": true, "submissionDeadline": null, "submissionOpen": true, "maxUploadBytes": 26214400
    },
    "team": {
      "id": "cm…", "name": "Team Rocket", "joinCode": "K7M2QX", "status": "READY", "isLeader": true,
      "members": [
        { "userId": "cm…", "name": "Asha Verma", "email": "asha@example.com", "school": "DPS Jaipur", "role": "LEADER", "joinedAt": "2026-11-02T10:00:00.000Z" },
        { "userId": "cm…", "name": "Rohan Mehta", "email": "rohan@example.com", "school": "DPS Jaipur", "role": "MEMBER", "joinedAt": "2026-11-02T10:05:00.000Z" }
      ],
      "latestSubmission": { "version": 2, "fileName": "pitch.pptx", "fileSizeBytes": 1048576, "submittedAt": "2026-11-03T09:00:00.000Z" }
    }
  }
}
```
- `participation.team` is `null` when signed out or not in a team. `latestSubmission` is `null` before the first upload.
- `status`: `FORMING` (fewer than `minTeamSize` members), `READY` (can submit) or `DISQUALIFIED`.
- Use each event's `slug` (e.g. `esummit27-schools`, `esummit27-schools-bazaar`) in the team endpoints below. Don't hard-code slugs.
- **Rounds (since 1.5.0).** Some events run over several rounds (e.g. "Video pitch" → "Business plan" → "Finale" on campus). `participation.event.rounds` lists them in order (`[{ number, name, submissionKind, isOnCampus, opensAt, closesAt }]`, empty for a simple event). Since 1.13.0 `opensAt` / `closesAt` are the dates a **new** entry would get (the batch open now, else the next to open). **Only the current round's dates are shown** (since 1.15.0, organisers' decision): here only **round 1** has dates (`null` there = not announced); later rounds always have `null` dates. Before the user registers, list every round's name, with dates only for round 1. `submissionKind` is `FILE` (PPT/PPTX/PDF upload, §5.3), `LINK` (a Google Drive link, §5.4) or `NONE`. An event with rounds always has `event.requiresSubmission: false`: submissions go per round instead.
- **`participation.track`** (since 1.5.0): the user's private path through the rounds, or `null` (signed out, not registered, or an event without rounds):
  ```json
  {
    "phase": { "number": 1, "name": "Phase 1" },
    "phaseConfirmed": true,
    "rounds": [
      { "number": 1, "name": "Video pitch", "submissionKind": "LINK", "isOnCampus": false, "state": "SHORTLISTED", "canSubmit": false,
        "instructions": "Upload a 2-minute video…", "opensAt": "…", "closesAt": "…",
        "submission": { "version": 2, "fileName": null, "fileSizeBytes": null, "linkUrl": "https://drive.google.com/…", "submittedAt": "…" } },
      { "number": 2, "name": "Business plan", "submissionKind": "FILE", "isOnCampus": false, "state": "OPEN", "canSubmit": true, "…": "…" },
      { "number": 3, "name": "Finale", "submissionKind": "NONE", "isOnCampus": true, "state": "LOCKED", "canSubmit": false, "instructions": null, "opensAt": null, "closesAt": null, "submission": null }
    ]
  }
  ```
  - A **phase** is a batch: the user joins the phase whose round 1 is open when they first submit (or register, if round 1 asks for nothing) and stays in it for every round. Dates (`opensAt`, `closesAt`) are that phase's. `phaseConfirmed: false` means not joined yet; `phase` is then the phase a new entry would join.
  - **Never show the phase to the user** (since 1.13.0, organisers' decision): no "Phase 1" / "You're in phase 2". Show only each round's dates: "Opens …" (if not open yet) and "Deadline …" (`closesAt`; for `submissionKind: NONE` say "Ends …"; for `isOnCampus` show the day from `opensAt`). Since 1.15.0 `LOCKED` rounds have `opensAt` / `closesAt` `null` again: a round's dates arrive only once the user qualifies for it (organisers' decision). Show a `LOCKED` round's **name only**.
  - **Show only the current round and the later rounds' names** (since 1.15.0): leave out rounds already passed, i.e. `SHORTLISTED` rounds that are followed by another round (keep a `SHORTLISTED` last round). The current round is the first one that isn't `SHORTLISTED`.
  - `state`: `LOCKED` (an earlier round isn't passed; name only, no dates), `UPCOMING` (not open yet or dates not announced), `OPEN` (nothing handed in yet), `SUBMITTED` (handed in, can still be replaced), `AWAITING_RESULT`, `MISSED` (closed without a submission), `SHORTLISTED`, `NOT_SHORTLISTED` (show "Not shortlisted"), `QUALIFIED` (the on-campus round: show "You're through, you need an E-Summit pass").
  - Submit only when `canSubmit` is `true` (in a team, only the leader, and the team must be `READY`). Results appear only after organisers publish them for the user's phase.
- `participation.teamsLocked` (since 1.5.0): `true` when team members can no longer change (after the submission deadline, or after the team's round 1 closes). Hide leave/remove when `true`.
- `participation.event.asksStartupDetails` (since 1.6.0): `true` only for Founders' 10. The solo founder or team leader sends `startup` when registering (§3.4) or creating the team (§5.2); people joining with a code send nothing. `participation.startup` is the entry's saved `{ companyName, startupName, cin }` (or `null`); show it on the registered screen.
- Removed in 1.5.0: `participation.finalist` and `participation.eventPass` (the per-event finalist pass was dropped; on-campus qualification is now the `QUALIFIED` round state).
- `participation.submission` (since 1.4.4): the latest upload that counts for this user (`{ version, fileName, fileSizeBytes, linkUrl, submittedAt }`, or `null`): the team's when in a team, their own when solo. `linkUrl` (since 1.5.0) is set for link submissions. For events with rounds use `track.rounds[].submission` instead.
- `participation.registered` (since 1.4.2): `true` when the user is signed up for this event at all, solo or in a team. With `team: null` it means a solo registration (show "You're registered" and a cancel option, §12.2).
- `participation.influencerSummit` (since 1.11.0): `null` on every event except the Influencer Summit, where it holds the creator status, the category list for the form and the Vote button's data (§16.6). When it isn't `null`, show the Influencer Summit box instead of the normal register and team buttons.
- `participation.eligible`: `true | false | null` (`null` when signed out or onboarding isn't complete). When it is `false`, hide the team buttons and show a message such as "This event is only for school students".
- `participation.event.registersElsewhere` and `participation.event.registrationUrl` (since 1.20.0): when `registersElsewhere` is `true` the event takes no registrations here. `registrationUrl` is the page to open, and is set **only** when the user is signed in, onboarded, `eligible` and `registrationOpen` is `true`; otherwise it is `null` (show the usual sign-in / complete-profile / not-eligible / closed states). Show one **Register** button that opens `registrationUrl` in the browser (`expo-web-browser`), with "Registration for this event happens on another page." No team buttons, no uploads. Nothing is recorded here, so `registered` stays `false`.

`GET /events/{slug}/participation` returns `{ signedIn, onboardingCompleted, eligible, event, team }` in the same shape (without the top-level event object) for any team event.

**Screen states:**

| Condition | Show |
| :--- | :--- |
| `announced: false` | Coming soon |
| for each item in `events` | One section per event; the rows below apply per event |
| not signed in | Event info + "Sign in to register" |
| `onboardingCompleted: false` | "Complete your profile" → §4 |
| `participation.eligible: false` | "This event is only for …" (no team buttons) |
| `event.registersElsewhere: true`, `event.registrationUrl` set | "Register" → opens the link in the browser (since 1.20.0) |
| `team: null`, `registrationOpen: true` | "Create a team" + "Join with a code" |
| `team: null`, `registrationOpen: false` | "Registration is closed" |
| `team` present | Team card: members, join code (to share), status. Leader: remove members, upload. Everyone: leave. |

### 5.2 Team actions

| Endpoint | Body | Success `data` | Errors |
| :--- | :--- | :--- | :--- |
| `POST /events/{slug}/teams` | `{ "name": "Team Rocket" }` (Founders' 10 also `"startup": {…}` as in §3.4) | `201 { "team": { "name", "joinCode" } }` | `ALREADY_REGISTERED`, `TEAM_NAME_TAKEN`, `REGISTRATION_CLOSED`, `EVENT_FULL`, `INDIVIDUAL_ONLY`, `NOT_ELIGIBLE`, `STARTUP_DETAILS_REQUIRED`, `STARTUP_ALREADY_REGISTERED` |
| `POST /events/{slug}/teams/join` | `{ "joinCode": "k7m2qx" }` | `{ "team": { "name" } }` | `TEAM_NOT_FOUND`, `TEAM_FULL`, `ALREADY_REGISTERED`, `REGISTRATION_CLOSED`, `EVENT_FULL`, `TEAM_LOCKED`, `NOT_ELIGIBLE` |
| `POST /events/{slug}/teams/leave` | none | `{ "disbanded": false }` | `NOT_IN_TEAM`, `LEADER_HAS_MEMBERS`, `TEAM_LOCKED` |
| `POST /events/{slug}/teams/remove-member` | `{ "userId": "cm…" }` | `{ "removed": true }` | `NOT_TEAM_LEADER`, `NOT_FOUND`, `TEAM_LOCKED`, `VALIDATION_ERROR` |

- **Team name:** 2–50 characters; letters (any language), numbers, spaces and `_ . ' & -`. Names are unique per event, ignoring case.
- **Join code:** 6 characters, case-insensitive (the server uppercases it). Codes never contain `0 O 1 I L`.
- **The creator becomes the leader.** Only the leader can remove members and upload.
- **Leaving:** a member can leave. A leader who is the only member disbands the team (`disbanded: true`). A leader with members must remove them first (`LEADER_HAS_MEMBERS`).
- **Locking:** teams can't change after the team has submitted, or after the submission deadline, or (events with rounds) once the team's round 1 closes (`TEAM_LOCKED`; see `participation.teamsLocked`).
- After any action, reload `GET /schools`.

### 5.3 Uploading the presentation (team leader, or the student on a solo registration)

The file goes **directly from the phone to Google Drive**; the API never handles the file bytes. Accepted formats: `.pptx`, `.ppt`, `.pdf`, up to 25 MB (`maxUploadBytes`). The event must have `requiresSubmission: true` (show the upload section only then) and `submissionOpen` must be `true`, **or**, for an event with rounds, the user's current round must have `submissionKind: "FILE"` and `canSubmit: true` (the file is then filed under that round; same three steps). **In a team**, only the leader uploads and the team must be `READY`. **Solo registrations** (since 1.4.4: `registered: true`, `team: null`) upload their own file the same way; versions count per person. Show the latest upload from `participation.submission`. `submissionOpen` still says whether teams can change (teams lock after the deadline), so it can be `true` on events without submissions.

**1. Get an upload URL — `POST /events/{slug}/submission/init`**
```json
{ "fileName": "pitch.pptx", "sizeBytes": 1048576 }
```
`200` → `{ "uploadUrl": "https://www.googleapis.com/upload/drive/v3/files?…&upload_id=…", "uploadToken": "9f86d081884c7d659a2feaa0c55ad015", "mimeType": "application/vnd.openxmlformats-officedocument.presentationml.presentation" }`

**2. Upload the bytes — `PUT {uploadUrl}`**
- Header `Content-Type: {mimeType}`. **No `Authorization` header**: the URL itself is a one-time credential, so don't log it.
- The body is the raw file. Its size must equal `sizeBytes` exactly.
- Success is HTTP `200` or `201` from Google. Example with Expo:
  ```ts
  import * as FileSystem from "expo-file-system/legacy"; // "expo-file-system" on older SDKs
  const res = await FileSystem.uploadAsync(uploadUrl, fileUri, {
    httpMethod: "PUT",
    headers: { "Content-Type": mimeType },
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
  });
  ```
- If the upload fails partway through, start again from step 1.

**3. Confirm — `POST /events/{slug}/submission/complete`**
```json
{ "uploadToken": "9f86d081884c7d659a2feaa0c55ad015" }
```
`200` → `{ "version": 2 }`
The server checks the actual file (real PDF or PowerPoint contents, size, owner). An invalid file is deleted and returns `INVALID_FILE`. This call is safe to retry: the same upload never creates two versions. Even if step 2 reported a network error, still call this endpoint, because the file may have arrived.

Each new upload becomes a new version, and organisers see the latest one.
Upload errors: `SUBMISSIONS_UNAVAILABLE` (uploads not switched on yet), `NOT_REGISTERED` (register first, solo or in a team), `NOT_TEAM_LEADER`, `TEAM_NOT_READY`, `SUBMISSION_CLOSED`, `INVALID_FILE`, `UPLOAD_NOT_FOUND` (complete was called before the file arrived, or the upload expired: retry or upload again), `VALIDATION_ERROR` (file too large, or the current round asks for a link), `RATE_LIMIT_EXCEEDED`.

### 5.4 Submitting a link — `POST /events/{slug}/submission/link` (since 1.5.0)

For rounds with `submissionKind: "LINK"` (e.g. a video). The user uploads the file to their own Google Drive and shares it with "Anyone with the link can view".
```json
{ "url": "https://drive.google.com/file/d/1AbC…/view" }
```
`200` → `{ "version": 1 }`. Sending another link replaces it (next version) until the round closes or a result is given. Only `https://drive.google.com/…` or `https://docs.google.com/…` links are accepted (`VALIDATION_ERROR` otherwise). Same rules as uploads: leader only in a team, team `READY`, `canSubmit: true`. Errors: `NOT_REGISTERED`, `NOT_TEAM_LEADER`, `TEAM_NOT_READY`, `SUBMISSION_CLOSED`, `VALIDATION_ERROR` (bad link, or the round asks for a file), `RATE_LIMIT_EXCEEDED` (20 per hour per user).

---

## 6. Site content — speakers, sponsors, investors, gallery, testimonials

Startups and the organising team are in §12.3–12.4.

Read-only, public (no token needed). Organisers manage this content in the website's admin panel, and the app shows what's there. Each list may be empty until content is added; show an empty state or hide the section.

Since 1.25.0, `GET /speakers`, `GET /sponsors` and `GET /investors` use the **Mobile app** column for both current and past groups, independently of the website. This applies with or without a `track` filter. Show only the groups returned by the API. With both groups off, the corresponding array is empty. No new request parameters or response fields are needed.

### 6.0 Main site or School Track — the `track` filter (since 1.4.0)

Events, speakers, sponsors, gallery items and testimonials each have a `track`: `MAIN` (main E-Summit), `SCHOOLS` (School Track) or `BOTH`. `GET /events`, `/speakers`, `/sponsors`, `/gallery` and `/testimonials` accept an optional `track` query parameter:

| `track` | Returns |
| :--- | :--- |
| *(not sent)* | everything, as before 1.4.0 |
| `main` | `MAIN` and `BOTH` items: use this on main E-Summit screens |
| `schools` | `SCHOOLS` and `BOTH` items: use this on School Track screens |

Any other value returns `400 VALIDATION_ERROR`. Every returned item also includes its `track` field.

### 6.1 Speakers — `GET /speakers`

Published speakers in display order. Hidden speakers are never returned. Query parameter: `track` (optional, §6.0).

**This year's and past speakers (since 1.12.0):** each speaker has `isPast` (`true` = from an earlier E-Summit). The organisers switch each group on or off in the admin panel; a switched-off group is simply not returned, so the list can be empty. Show this year's speakers (`isPast: false`) first and the past ones under a **"Past speakers"** heading (on the home screen as their own sliding row).
```json
{
  "speakers": [
    {
      "id": "cm…", "name": "Priya Sharma", "designation": "Founder & CEO", "organization": "Acme Labs",
      "talkTitle": "Building for Bharat", "bio": "Priya founded…",
      "photoUrl": "https://…", "linkedinUrl": "https://www.linkedin.com/in/…", "track": "MAIN", "isPast": false
    }
  ]
}
```
Every field except `id`, `name`, `track` and `isPast` may be `null`. `bio` is plain text; keep its line breaks.

### 6.2 Sponsors — `GET /sponsors`

Sponsors in display order. Query parameter: `track` (optional, §6.0).

**This year's and past sponsors (since 1.16.0):** each sponsor has `isPast` (`true` = sponsored an earlier E-Summit). As with speakers, the organisers switch each group on or off; a switched-off group is simply not returned, so the list can be empty. Show this year's sponsors (`isPast: false`, grouped by tier) first and the past ones under a **"Past partners"** heading (no tiers).
```json
{ "sponsors": [ { "id": "cm…", "name": "Acme", "tier": "Gold", "logoUrl": "https://…", "websiteUrl": "https://acme.com", "track": "BOTH", "isPast": false } ] }
```
`tier` is free text set by organisers (e.g. `"Title"`, `"Gold"`) or `null`; to group by tier, keep the order the API returns. `websiteUrl` may be `null`.

### 6.3 Gallery — `GET /gallery`

Photos and videos, newest first. Query parameters: `event` (optional event slug, e.g. `esummit27-schools`, to show only that event's items), `track` (optional, §6.0), `page` (default 1), `limit` (1–50, default 30).
```json
{
  "items": [
    {
      "id": "cm…", "title": "Opening ceremony", "mediaUrl": "https://…", "mediaType": "IMAGE",
      "createdAt": "2026-11-02T10:00:00.000Z", "track": "SCHOOLS", "event": { "slug": "esummit27-schools", "title": "Schools Track" }
    }
  ],
  "pagination": { "page": 1, "limit": 30, "totalItems": 1, "totalPages": 1, "hasNextPage": false }
}
```
`mediaType` is `IMAGE` or `VIDEO`. `title` and `event` may be `null`. `mediaUrl` is an https link chosen by organisers and may point to Google Drive, so it can't always be shown inline. If a link doesn't load as an image or video, open it in the browser instead.

### 6.4 Testimonials — `GET /testimonials`

Testimonials in display order. Query parameter: `track` (optional, §6.0).
```json
{ "testimonials": [ { "id": "cm…", "quote": "Best weekend of the year!", "name": "Rahul", "role": "Participant, E-Summit '26", "track": "MAIN" } ] }
```

### 6.5 Campus locations — `GET /locations` (since 1.14.0)

Places on campus for the **Map tab** (VLTC, OAT, hostels, canteens, help desk…), an **app-only table** (§7A): changed on the website (Admin → App data → Campus locations) or from the app team's panel, by people with the App data permission. Public, no token. Query parameter: `category` (optional), one of `HOSTEL`, `VENUE`, `FOOD`, `PARKING`, `HELP_DESK`, `MEDICAL`, `WASHROOM`, `ATM`, `GATE`, `OTHER`, in any letter case (`venue` works). Hidden places are never returned. Sorted by `displayOrder`, then `name`.
```json
{
  "locations": [
    { "id": "loc_vltc", "name": "VLTC", "category": "VENUE", "description": null, "latitude": 26.862974, "longitude": 75.81444, "imageUrl": null, "displayOrder": 0 }
  ]
}
```
- `description` and `imageUrl` may be `null`; every other field is always there. `id` is opaque (don't parse it). No places → `{ "locations": [] }` with `200`.
- Open a place in Google Maps: `https://www.google.com/maps/search/?api=1&query={latitude},{longitude}`. Directions: `https://www.google.com/maps/dir/?api=1&destination={latitude},{longitude}`. No Maps API key is needed.
- An unknown `category` → `400 VALIDATION_ERROR` with `details.issues: [{ "path": "category", … }]`.
- The response may be cached for 5 minutes (`Cache-Control: public, max-age=300`); places rarely change.
- Events still give their place as free text (`location`); they aren't linked to these places yet.

### 6.6 Investors — `GET /investors` (since 1.16.0)

Published investors (people: angels, VC partners, fund managers) in display order. Hidden investors are never returned. Query parameter: `track` (optional, §6.0). Public, no token.

**This year's and past investors:** same rules as speakers (§6.1). Each investor has `isPast`; each group is returned only while the organisers have it switched on, so the list can be empty (then leave the investors block out). Show this year's investors first and the past ones under a **"Past investors"** heading (on the home screen as their own sliding row).
```json
{
  "investors": [
    {
      "id": "cm…", "name": "Asha Rao", "designation": "Partner", "organization": "Seed Fund",
      "bio": "Asha backs…", "photoUrl": "https://…", "linkedinUrl": "https://www.linkedin.com/in/…",
      "track": "MAIN", "isPast": false
    }
  ]
}
```
Every field except `id`, `name`, `track` and `isPast` may be `null`. `organization` is the investor's firm or fund. `bio` is plain text; keep its line breaks. Errors: `VALIDATION_ERROR` (bad `track`).

### 6.7 Emergency contacts — `GET /emergency-contacts` (since 1.23.0)
Public, no token. People and desks attendees can call during the summit (**Profile → Emergency contacts**), in display order (then name); hidden contacts are never returned. Organisers and the app team keep them up to date (§7A, `app-data-guide.md`).
```json
{ "contacts": [
  { "id": "cm…", "name": "Rahul Verma", "position": "Overall coordinator", "phone": "+919800000000" },
  { "id": "cm…", "name": "Medical room", "position": null, "phone": "+911412529000" } ] }
```
Show `name`, then `position` under it when it isn't `null`, and a call button that opens the dialer with `phone` (`tel:` link; strip spaces, `-` and brackets first). With no contacts: "Contacts coming soon". Cached for 5 minutes (`Cache-Control: public, max-age=300`); cache it on the phone too, so it works offline.

---

## 7. Admin — `GET /admin/events/{slug}/registrations`

> **Not used by the app.** The app has no admin panel (organisers' decision, December 2026): organisers manage events, passes, ambassadors and content on the website at `/admin`, and the app shows the results through the other endpoints. This endpoint stays for possible later use; don't build a screen for it.

Bearer token required. Only E-Summit organisers with admin access granted on the website can use it; anyone else gets `FORBIDDEN`. Query parameters: `page` (default 1), `limit` (1–100, default 50).
```json
{
  "event": { "id": "cm…", "title": "Schools Track", "slug": "esummit27-schools", "capacity": null, "totalRegistrations": 142, "remainingCapacity": null },
  "participants": [
    {
      "registrationId": "cm…", "registeredAt": "2026-10-24T12:05:00.000Z",
      "team": { "id": "cm…", "name": "Team Rocket", "role": "LEADER" },
      "user": { "id": "cm…", "name": "Asha Verma", "email": "asha@example.com", "phoneNumber": "+91…", "profession": "SCHOOL_STUDENT", "instituteName": "DPS Jaipur" }
    }
  ],
  "pagination": { "page": 1, "limit": 50, "totalItems": 142, "totalPages": 3, "hasNextPage": true }
}
```
`team` is `null` for individual registrations. Every call is recorded in the audit log, because it returns personal data.

---

## 7A. App-only data — `/app-admin/...` (since 1.14.0)

Tables that exist **only for the app** (today: **campus locations**, §6.5, and **emergency contacts**, §6.7) can be changed from the app team's own small panel. **Full guide, rules and examples: [`app-data-guide.md`](./app-data-guide.md).**

- Needs a Bearer token of an account with the **App data permission**. E-Summit global admins give it on the website (Admin → App data access). Even full website admins need it; website admin access is not needed.
- No token → `401 UNAUTHORIZED`; no permission → `403 FORBIDDEN`. Every change is recorded in the website's audit log.
- Never connect to the database; these endpoints are the only way to change app-only data.

| Method & path | What it does |
| :--- | :--- |
| `GET /app-admin/access` | `{ "canEditAppData": true \| false }` for the signed-in account (any signed-in account may ask) |
| `GET /app-admin/locations` | Every place, hidden ones included, with `isActive`, `createdAt`, `updatedAt` |
| `POST /app-admin/locations` | Add a place: `name`, `category`, `latitude`, `longitude` required; `description`, `imageUrl`, `displayOrder`, `isActive` optional. `201 { location }` |
| `PATCH /app-admin/locations/{id}` | Change only the fields sent (`""`/`null` clears `description` or `imageUrl`). `200 { location }` |
| `DELETE /app-admin/locations/{id}` | Delete for good (prefer `PATCH { "isActive": false }`). `200 { deleted: true }` |
| `GET /app-admin/emergency-contacts` | (since 1.23.0) Every contact, hidden ones included, with `displayOrder`, `isActive`, `createdAt`, `updatedAt` |
| `POST /app-admin/emergency-contacts` | Add a contact: `name` (2–100), `phone` (7–20 characters: digits, `+`, spaces, `-`, brackets; at least 7 digits) required; `position` (up to 100), `displayOrder` (0–9999), `isActive` optional. `201 { contact }` |
| `PATCH /app-admin/emergency-contacts/{id}` | Change only the fields sent (`""`/`null` clears `position`). `200 { contact }` |
| `DELETE /app-admin/emergency-contacts/{id}` | Delete for good (prefer `PATCH { "isActive": false }`). `200 { deleted: true }` |

Unknown fields are refused (`VALIDATION_ERROR`). Sending `"26.862974, 75.814440"` as `latitude` fills both coordinates.

---

## 8. Endpoint summary

| Method & path | Auth | Section |
| :--- | :--- | :--- |
| `POST /auth/google` | – | 2.3 |
| `POST /auth/otp/send` | – | 2.4 |
| `POST /auth/otp/verify` | – | 2.4 |
| `POST /auth/token/refresh` | – | 2.5 |
| `POST /auth/logout` | Bearer | 2.6 |
| `POST /auth/register` | – | 2.7 |
| `POST /auth/verify-email` | – | 2.8 |
| `POST /auth/resend-verification` | – | 2.8 |
| `POST /auth/login` | – | 2.9 |
| `POST /auth/forgot-password` | – | 2.10 |
| `POST /auth/reset-password` | – | 2.10 |
| `POST /users/me/password` | Bearer | 2.11 |
| `POST /auth/apple` | – | 2.12 |
| `GET /users/me/delete` | Bearer | 4.4 |
| `POST /users/me/delete` | Bearer | 4.4 |
| `GET /users/me` | Bearer | 4.1 |
| `GET /users/me/onboarding` | Bearer | 4.2 |
| `POST /users/me/onboarding` | Bearer | 4.3 |
| `GET /events` | optional | 3.2 |
| `GET /events/{slug}` | optional | 3.3 |
| `POST /events/{slug}/register` | Bearer + onboarded | 3.4 |
| `GET /events/{slug}/registration` | Bearer | 3.5 |
| `GET /schools` | optional | 5.1 |
| `GET /events/{slug}/participation` | optional | 5.1 |
| `POST /events/{slug}/teams` | Bearer + onboarded | 5.2 |
| `POST /events/{slug}/teams/join` | Bearer + onboarded | 5.2 |
| `POST /events/{slug}/teams/leave` | Bearer + onboarded | 5.2 |
| `POST /events/{slug}/teams/remove-member` | Bearer + onboarded | 5.2 |
| `POST /events/{slug}/submission/init` | Bearer + onboarded | 5.3 |
| `POST /events/{slug}/submission/complete` | Bearer + onboarded | 5.3 |
| `POST /events/{slug}/submission/link` | Bearer + onboarded | 5.4 |
| `GET /speakers` | – | 6.1 |
| `GET /sponsors` | – | 6.2 |
| `GET /investors` | – | 6.6 |
| `GET /gallery` | – | 6.3 |
| `GET /testimonials` | – | 6.4 |
| `GET /locations` | – | 6.5 |
| `GET /emergency-contacts` | – | 6.7 |
| `GET /app-admin/access` | Bearer | 7A |
| `GET`, `POST /app-admin/locations` | Bearer + App data permission | 7A |
| `PATCH`, `DELETE /app-admin/locations/{id}` | Bearer + App data permission | 7A |
| `GET`, `POST /app-admin/emergency-contacts` | Bearer + App data permission | 7A |
| `PATCH`, `DELETE /app-admin/emergency-contacts/{id}` | Bearer + App data permission | 7A |
| `GET /admin/events/{slug}/registrations` | Bearer + E-Summit admin (not used by the app) | 7 |
| `DELETE /events/{slug}/register` | Bearer + onboarded | 12.2 |
| `GET /startups` | – | 12.3 |
| `GET /team` | – | 12.4 |
| `GET /passes` | optional | 12.5 |
| `GET /users/me/passes` | Bearer | 12.6 |
| `GET /users/me/accommodation` | Bearer | 12.7 |
| `GET /users/me/notifications` | Bearer | 13.1 |
| `POST /users/me/notifications/read` | Bearer | 13.2 |
| `GET /users/me/ambassador` | Bearer | 14.1 |
| `POST /users/me/ambassador` | Bearer + onboarded | 14.2 |
| `POST /users/me/ambassador/details` | Bearer | 14.3 |
| `GET /ambassadors/leaderboard` | Bearer + approved ambassador | 14.4 |
| `GET /influencers/categories` | optional | 16.2 |
| `GET /influencers/categories/{slug}` | optional | 16.3 |
| `POST /influencers/votes` | Bearer (verified, onboarded) | 16.4 |
| `DELETE /influencers/votes/{categorySlug}` | Bearer | 16.4 |
| `GET /users/me/influencer` | Bearer | 16.5 |
| `GET /users/me/entry-qr` | Bearer | 18.1 |
| `GET /scanner/access` | Bearer | 18.2 |
| `POST /scanner/scan` | Bearer + scanner | 18.3 |
| `GET /scanner/people` | Bearer + scanner | 18.4 |
| `POST /scanner/mark` | Bearer + scanner | 18.4 |
| `POST /scanner/undo` | Bearer + scanner | 18.5 |
| `GET /scanner/entries` | Bearer + scanner | 18.6 |
| `GET /scanner/passes` | Bearer + scanner | 18.8 |
| `GET /scanner/passes/person` | Bearer + scanner who can give passes | 18.8 |
| `POST /scanner/passes/quote` | Bearer + scanner who can give passes | 18.8 |
| `POST /scanner/passes/give` | Bearer + scanner who can give passes | 18.8 |
| `POST /scanner/passes/take-back` | Bearer + scanner who can give passes | 18.8 |

---

## 9. Error codes

| Code | Usual HTTP status | Meaning / what the app should do |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | 400 | Input failed validation. Show `message`; `details.issues` gives the fields. |
| `INVALID_REQUEST` | 400 | Body isn't valid JSON. |
| `UNAUTHORIZED` | 401 | No or malformed Bearer token → sign in. |
| `TOKEN_EXPIRED` | 401 | Refresh (single-flight), then retry. |
| `INVALID_TOKEN` | 401 | Token invalid or revoked → clear tokens, sign in. |
| `INVALID_CREDENTIALS` | 401 | Wrong email or password (§2.9). Offer "Forgot password?" and Google. |
| `EMAIL_NOT_VERIFIED` | 403 | Verify the email first: show "Resend the link" (§2.8). |
| `EMAIL_IN_USE` | 409 | Sign-up with an email that already has an account: offer Log in / Google / Forgot password. |
| `LINK_INVALID` | 400 | Verification or reset link is wrong, used or expired: ask for a new email. |
| `WRONG_PASSWORD` | 400 | Current password missing or incorrect (§2.11, §4.4). |
| `ACCOUNT_LOCKED` | 409 | The account can't be deleted here (organiser, or has passes): show the message (§4.4). |
| `OTP_INVALID` | 401 | Wrong or expired code → let the user retry or request a new code. |
| `FORBIDDEN` | 403 | No permission. |
| `ONBOARDING_REQUIRED` | 403 | Open the onboarding form (§4). |
| `NOT_FOUND` | 404 | Event or member not found. |
| `NOT_ELIGIBLE` | 403 | The user's profession isn't allowed for this event. Show `message`. |
| `ALREADY_REGISTERED` | 409 | Already registered or already in a team for this event → reload state. |
| `STARTUP_DETAILS_REQUIRED` | 400 | Founders' 10: send `startup` (§3.4) when registering or creating the team. |
| `STARTUP_ALREADY_REGISTERED` | 409 | Founders' 10: a company with this CIN has already entered. |
| `EVENT_FULL` | 409 | Event capacity reached. |
| `REGISTRATION_CLOSED` | 409 | Registration isn't open. |
| `TEAM_REGISTRATION_REQUIRED` | 409 | Team-only event: use the team endpoints. |
| `INDIVIDUAL_ONLY` | 400 | The event doesn't accept teams. |
| `TEAM_NAME_TAKEN` | 409 | Ask for another name. |
| `TEAM_NOT_FOUND` | 404 | No team with that code for this event. |
| `TEAM_FULL` | 409 | The team already has `maxTeamSize` members. |
| `TEAM_LOCKED` | 403 / 409 | The team can no longer change (submitted, past the deadline, or disqualified). |
| `NOT_REGISTERED` | 403 | Upload attempted without registering for the event (since 1.4.4). |
| `ALREADY_SUBMITTED` | 409 | A solo registration with an upload can't be cancelled (since 1.4.4). |
| `TEAM_NOT_READY` | 403 | Fewer than `minTeamSize` members, so the team can't submit yet. |
| `NOT_IN_TEAM` | 403 / 404 | The user has no team for this event. |
| `NOT_TEAM_LEADER` | 403 | Leader-only action. |
| `LEADER_HAS_MEMBERS` | 409 | The leader must remove members before leaving. |
| `SUBMISSIONS_UNAVAILABLE` | 503 | Uploads aren't switched on yet. Try later. |
| `SUBMISSION_CLOSED` | 403 | The submission deadline has passed, or the event doesn't take submissions (`requiresSubmission: false`). |
| `UPLOAD_NOT_FOUND` | 404 | No uploaded file for that `uploadToken`. |
| `INVALID_FILE` | 400 | Wrong file type, damaged file or wrong size. |
| `NOT_AMBASSADOR` | 403 / 404 | Campus Ambassador action by someone who isn't one (since 1.8.0): reload §14.1. |
| `ALREADY_APPLIED` | 409 | The user has already applied: to the CA programme (since 1.8.0) or as an Influencer Summit creator (since 1.11.0). One application each. |
| `APPLICATIONS_CLOSED` | 403 | CA applications are closed right now (since 1.8.0). Influencer Summit applications follow the event's registration, so they give `REGISTRATION_CLOSED`. |
| `VOTING_CLOSED` | 403 | Influencer Summit voting isn't open right now (since 1.11.0). Reload §16.2 and show `program.voting`. |
| `INFLUENCER_CANNOT_VOTE` | 403 | The user applied as an Influencer Summit creator (pending or approved), so they can't vote (since 1.11.0). |
| `INFLUENCER_DETAILS_REQUIRED` | 400 | Registering for the Influencer Summit without the `influencer` object (since 1.11.0). Open the apply form (§16.6). |
| `INFLUENCER_LOCKED` | 409 | An approved or removed Influencer Summit creator tried to cancel their registration (since 1.11.0). Show the message; they contact the organisers. |
| `REGISTERS_ELSEWHERE` | 409 | Registering here for an event that registers on another page (since 1.20.0): open `participation.event.registrationUrl` instead (§3.1). |
| `NOT_SCANNER` | 403 | Scanner endpoint called by someone without scanner access (since 1.19.0): hide the Scanner screen (§18.2). |
| `ALREADY_ENTERED` | 409 | Marking someone present who is already in (since 1.19.0, §18.4). Show `message`. A scan that finds them already in is not an error: it returns `result: "DENIED"` (§18.3). |
| `CANNOT_ISSUE_PASSES` | 403 | Giving or taking back a pass by a scanner who may not (since 1.21.0): hide Give a pass (`canIssuePasses`, §18.2). |
| `PASS_SOLD_OUT` | 409 | No stock left for that pass (since 1.21.0, §18.8). |
| `ALREADY_HAS_PASS` | 409 | The person, or someone in their team, already has that pass (since 1.21.0, §18.8). Show `message`. |
| `PROMO_INVALID` | 400 | The promo or Campus Ambassador code can't be used; `message` says why (since 1.21.0, §18.8). |
| `ALREADY_TAKEN_BACK` | 409 | That pass was already taken back (since 1.21.0, §18.8): reload the person's passes. |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many attempts. Wait `Retry-After` seconds if present, otherwise about a minute. |
| `SERVICE_UNAVAILABLE` | 503 | Temporary server-side issue. |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected error. Show a generic retry message. |

## 10. Rate limits

Limits are shared with the website for the same user. Treat them as approximate. They may be counted per server unless the deployment uses a shared store (Upstash Redis).

| Action | Limit |
| :--- | :--- |
| Google sign-in | 20 / 15 min per IP |
| OTP send | 10 / 15 min per IP, 5 / hour per email |
| OTP verify | 20 / 15 min per IP, and 5 wrong attempts per code |
| Token refresh | 60 / 15 min per IP |
| Email + password log in | 10 / 15 min per email, 30 / 15 min per IP (website and app together) |
| Sign up | 5 / 10 min per IP (website and app together) |
| Resend verification, forgot password | 3 / 15 min per email and IP |
| Verify email link | 10 / 10 min per IP |
| Reset password | 5 / 15 min per IP |
| Sign in with Apple | 20 / 15 min per IP |
| Delete account | 5 / hour per user |
| Set / change password | 5 / 15 min per user |
| Onboarding save | 20 / hour per user |
| Individual register (also Influencer Summit applications) | 20 / hour per user (website and app together) |
| Create team | 10 / hour per user |
| Join team | 15 / 15 min per user |
| Cancel registration | 10 / hour per user |
| Leave team | 10 / hour per user |
| Upload init | 10 / hour per user |
| Submit link | 20 / hour per user |
| CA application | 10 / hour per user (website and app together) |
| CA details (Instagram) | 10 / hour per user (website and app together) |
| Mark notifications read | 60 / minute per user |
| Influencer Summit vote (cast or change) | 30 / 10 min per user (website and app together) |
| Scanner: scan | 240 / minute per scanner (website and app together) |
| Scanner: find a person | 90 / minute per scanner (website and app together) |
| Scanner: check a pass price, give a pass | share the "find a person" limit (since 1.21.0) |
| Contact form | 5 / hour and 20 / day per IP; 3 / hour and 10 / day per email address (website and app together) |

Emails caused by a user's own actions (registering, cancelling, teams, submissions, CA application) are capped at 5 an hour and 20 a day per address, and the same email about the same thing is sent at most once an hour. Over the cap the email is skipped silently; the in-app notification is still created and the API response is unchanged.

## 11. Running the API locally

The API is part of the website repo (`website/`). Ask the organisers for repository access and a development `.env.local`. Never commit or share secrets.
```bash
cd website
npm install
npm run dev        # → http://localhost:3000/api/v1
```
On an Android emulator use `http://10.0.2.2:3000`. On a physical device use your computer's LAN IP.
OTP emails are printed to the server console when no email provider is configured locally. Uploads return `SUBMISSIONS_UNAVAILABLE` until Google Drive credentials are configured.

## 12. Startups, team, passes and hostel bed

**The app shows passes but never sells them** (organisers' decision). Buying, upgrading and booking a hostel bed happen on the website:
- Every "Buy" button opens `buyUrl` in the browser (e.g. `WebBrowser.openBrowserAsync(buyUrl)` from `expo-web-browser`). It points to the School Track passes page for school students and to the main passes page for everyone else.
- The user signs in on the website with the **same account**: Google, or email and password. Someone who signed up in the app with an email code has no password yet: they tap **Forgot password** on the website once to set one. (A website "Email me a code" sign-in is planned; nothing changes for the app when it comes.)
- When the browser closes or the app comes back to the foreground, reload `GET /users/me/passes` (§12.6) so a new pass shows at once.
- Don't show prices with "buy in app" wording, and don't use in-app purchase. Passes are tickets to a real event on campus, which the app stores let apps sell outside the app.

**Pass products (organisers' plan):** the **E-Summit pass** (all 3 days), the **E-Summit pass + accommodation**, the **School students pass** (school students only), the **Genisys team pass** (one price per team, only for Genisys teams in the on-campus round) and paid **school workshops** (add-ons). No day passes. Prices and sale dates are set by the organisers in the admin panel; until they publish passes, `GET /passes` returns an empty list. The summit runs **15–17 January 2027**.

### 12.1 Event eligibility (implemented)
Organisers can limit an event to some participant types (e.g. the Schools Track to school students).
- The event object (§3.1) gains `"eligibleProfessions": ["SCHOOL_STUDENT"]`. Values are the `Profession` values from §4.2. **An empty array means everyone can register.**
- `participation` (`GET /schools`, `GET /events/{slug}/participation`) gains `"eligible": true | false | null` (`null` when signed out or onboarding isn't complete).
- Register, create team and join team return `403 NOT_ELIGIBLE` with a ready-to-show message, e.g. `"This event is only for school students."`
- Leaving a team, cancelling and uploads are not affected.

### 12.2 Cancel registration — `DELETE /events/{slug}/register` (implemented)
Bearer token required, onboarding complete. No body. For individual registrations only.
`200` → `{ "cancelled": true }`
Errors: `NOT_FOUND` (not registered), `TEAM_LOCKED` (registered through a team: leave the team instead, §5.2), `REGISTRATION_CLOSED` (registration has closed, so it can't be cancelled), `INFLUENCER_LOCKED` (since 1.11.0: an approved or removed Influencer Summit creator can't withdraw; they ask the organisers).

On the Influencer Summit, cancelling while the application is still pending is **withdrawing**: the registration and the application are both removed, and the person can apply again while registration is open.

### 12.3 Startups — `GET /startups`
Public. Approved E-Summit startups only, sorted by name.
```json
{
  "startups": [
    {
      "id": "cm…", "name": "Acme Robotics", "slug": "acme-robotics", "description": "Plain text…",
      "founderNames": ["Asha Verma", "Rohan Mehta"], "logoUrl": "https://…", "websiteUrl": "https://acme.dev"
    }
  ]
}
```
`logoUrl` and `websiteUrl` may be `null`. `description` is plain text; keep line breaks. An empty list means none are published yet: hide the section.

### 12.4 Organising team — `GET /team`
Public. Sections and members in the organisers' display order. Sections without members are left out. No email addresses are returned.
```json
{
  "sections": [
    {
      "id": "cm…", "name": "Core Team",
      "members": [
        { "id": "cm…", "name": "Asha Verma", "roleTitle": "Overall Coordinator", "photoUrl": "https://…",
          "linkedinUrl": "https://www.linkedin.com/in/…", "bio": null, "batchYear": 2027 }
      ]
    }
  ]
}
```
`photoUrl`, `linkedinUrl` and `bio` may be `null`.

### 12.5 Pass catalog — `GET /passes`
Public; send a Bearer token if you have one (it fills `owned` and picks the right `buyUrl`). Query: `track` (`main` | `schools`, optional, §6.0). This is the same list as the website's passes pages.
```json
{
  "passes": [
    {
      "id": "cm…", "name": "E-Summit pass + accommodation", "description": "Plain text…",
      "kind": "MAIN", "pricing": "PER_PERSON",
      "priceInPaise": 149900, "currency": "INR",
      "includesAccommodation": true,
      "validDays": ["2027-01-15", "2027-01-16", "2027-01-17"],
      "eligibleProfessions": [],
      "requiresPassTypeIds": [],
      "features": ["All talks and competitions", "Hostel bed for 3 nights"],
      "maxPerUser": 1,
      "status": "ON_SALE", "salesOpensAt": null, "salesClosesAt": "2027-01-12T18:29:59.000Z",
      "track": "MAIN",
      "event": null,
      "available": true,
      "owned": false
    }
  ],
  "checkoutEnabled": false,
  "buyUrl": "https://esummit.ecellmnit.org.in/passes"
}
```
- **Price:** `priceInPaise / 100` rupees (`149900` → ₹1,499). `0` means free.
- `kind`: `MAIN` (a pass on its own) or `ADDON` (bought on top of a pass listed in `requiresPassTypeIds`, e.g. a workshop).
- `pricing`: `PER_PERSON`, or `PER_TEAM` (one price for the whole team of `event`, bought by the team leader: the Genisys team pass). `event` is `{ "slug", "title" }` for event passes, otherwise `null`.
- `validDays`: summit days (India dates) the pass lets the holder in: show them as "Day 1 · 15 Jan" etc. Empty for add-ons.
- `features`: perks, one line each: show them as a list on the card.
- `eligibleProfessions`: who may buy it (§4.2 values); `[]` means everyone. If the user's `profession` isn't listed, show the pass as "Not for you" or hide it.
- `status`: `ON_SALE`, `SOLD_OUT` or `TEMPORARILY_UNAVAILABLE`.
- **Button on each card, in this order:**
  1. `owned: true` → "You have this pass" (opens My passes, §12.6).
  2. `checkoutEnabled: false` → "On sale soon" (disabled). Payments aren't open on the website yet; this turns `true` when they are, with no app update needed.
  3. `available: true` → **"Buy on website"**: opens `buyUrl`.
  4. Otherwise "Sold out" (`SOLD_OUT`) or "Not available right now".

### 12.6 My passes — `GET /users/me/passes`
Bearer token required.
```json
{
  "passes": [
    {
      "id": "cm…", "passCode": "P27-7KQM-X2RD", "status": "ACTIVE",
      "qrCodeData": "ES27:P27-7KQM-X2RD:3f9a1c0b7e2d4a56",
      "purchasedAt": "2026-12-01T10:00:00.000Z",
      "type": { "id": "cm…", "name": "E-Summit pass + accommodation", "kind": "MAIN", "pricing": "PER_PERSON",
                "includesAccommodation": true, "features": ["…"] },
      "event": null,
      "validDays": ["2027-01-15", "2027-01-16", "2027-01-17"],
      "checkIns": [ { "day": "2027-01-15", "checkedInAt": "2027-01-15T03:40:00.000Z" } ],
      "upgradedTo": null
    }
  ],
  "hasActivePass": true,
  "buyUrl": "https://esummit.ecellmnit.org.in/passes"
}
```
- **`hasActivePass: false` → show a "Buy your E-Summit pass" button** (on this screen and the profile/home screen) that opens `buyUrl`. `true` means the user holds an active main pass (add-ons don't count).
- **Since 1.19.0 the gate scans the account's entry QR (§18.1), not this one.** Show the entry QR as the QR to scan; on this screen show the pass's name, days and `passCode`. `qrCodeData` stays in the response but nothing scans it.
- `qrCodeData` is `null` unless `status` is `ACTIVE`. `status`: `ACTIVE` (show the QR), `UPGRADED` (replaced by the pass in `upgradedTo` = `{ "id", "passCode" }`; don't show its QR), `CANCELLED` or `REVOKED` (show as not valid).
- `validDays` are India dates. `checkIns` stays empty: gate entry is recorded on the account (§18), not on the pass.
- **Since 1.21.0:** passes the organisers **gave by hand** (free or paid outside the site) are listed like bought ones. A **team pass** (e.g. the Genisys team pass, `pricing: "PER_TEAM"`) appears on **every member's** account, each with their own `passCode`. An **event pass** (`event` set) with no days of its own has `validDays` = its event's date(s); it lets the holder in at the gate on those days and into that event only (§18.3).

### 12.7 My hostel bed — `GET /users/me/accommodation`
Bearer token required. Booking and cancelling happen on the website.
```json
{
  "booking": {
    "bookingReference": "ACC27-K7M2QX", "status": "CONFIRMED",
    "block": { "name": "Hostel 5, Block A", "location": "MNIT Jaipur", "checkInDate": "2027-01-14T00:00:00.000Z", "checkOutDate": "2027-01-18T00:00:00.000Z" },
    "roomNumber": null, "checkInStatus": "PENDING"
  }
}
```
`booking` is `null` when the user has no bed: hide the section. `roomNumber` is `null` until organisers assign it ("Room to be assigned"). `checkInStatus`: `PENDING`, `CHECKED_IN`, `CHECKED_OUT`.

### 12.8 Not in v1
- Push notifications (the app polls §13 instead).
- Buying passes in the app (website only, see above).
- Admin screens for organisers' data (§7). The app-only data panel (§7A) and the scanner (§18) are the exceptions.

---

## 13. Notifications

The same notifications the website shows on **My summit**. The server creates them when something happens to the user: registered or cancelled, team created / joined / member left / removed / leader changed / team ready, results published, event details changed (time, place), Campus Ambassador application / approval / rewards, and access granted by organisers. There is **no push in v1**: load them when the app opens or comes to the foreground, and on pull-to-refresh.

### 13.1 List — `GET /users/me/notifications`
Bearer token required. Query: `limit` (1–50, default 30). Newest first.
```json
{
  "notifications": [
    {
      "id": "cm…", "type": "TEAM_MEMBER_JOINED",
      "title": "Rohan joined Team Rocket", "body": "Your team now has 3 members.",
      "link": "/events/genisys", "url": "https://esummit.ecellmnit.org.in/events/genisys",
      "readAt": null, "createdAt": "2026-12-03T10:15:00.000Z"
    }
  ],
  "unreadCount": 3
}
```
- Show `unreadCount` as a badge on the bell / profile tab.
- `body`, `link` and `url` may be `null`. `link` is a website path; `url` is the full address.
- **Tapping one:** if `link` is `/events/{slug}` or `/schools/events/{slug}`, open that event's screen in the app; if it starts with `/ca`, open the Campus Ambassador section (§14); otherwise open `url` in the browser.
- `type` is for the icon, e.g. `REGISTERED`, `REGISTRATION_CANCELLED`, `TEAM_CREATED`, `TEAM_JOINED`, `TEAM_MEMBER_JOINED`, `TEAM_MEMBER_LEFT`, `TEAM_REMOVED`, `TEAM_LEADER_CHANGED`, `TEAM_READY`, `TEAM_DELETED`, `RESULTS_UPDATED`, `PHASE_ASSIGNED`, `EVENT_CHANGED`, `CA_APPLIED`, `CA_APPROVED`, `CA_REJECTED`, `CA_REMOVED`, `CA_REWARD`, `ACCESS_GRANTED`. New types can appear: use a generic icon for unknown ones.

### 13.2 Mark as read — `POST /users/me/notifications/read`
Bearer token required. Body `{ "ids": ["cm…", "cm…"] }` (1–100 ids) marks those; an empty body (or no `ids`) marks all of them, like opening the list on the website.
`200` → `{ "marked": 2 }`. Ids that aren't the user's are ignored.

---

## 14. Campus Ambassadors (profile page)

Campus Ambassadors (CAs) are students who promote E-Summit at their college with a personal referral code. Signed-in users see a CA section on their **profile page**; what it shows depends on `status`. Everything comes from the server (rewards, tasks, wording), so nothing about the programme is hard-coded in the app.

### 14.1 My CA section — `GET /users/me/ambassador`
Bearer token required. Works for every signed-in user.
```json
{
  "status": "APPROVED",
  "applicationsOpen": true,
  "missing": [],
  "application": {
    "college": "MNIT Jaipur", "yearOfStudy": "2nd year", "city": "Jaipur", "phone": "+91 98765 43210",
    "instagram": "@asha.v", "linkedin": null, "motivation": "Plain text…",
    "appliedAt": "2026-11-20T09:00:00.000Z", "reviewedAt": "2026-11-21T12:00:00.000Z"
  },
  "program": {
    "tagline": "Represent E-Summit ’27 at your college…",
    "topCount": 5,
    "speaker": null,
    "topRewards": [ { "title": "Hampers worth ₹5,000+", "text": "…" }, { "title": "Story mention", "text": "…" }, { "title": "Meet a star speaker", "text": "…" } ],
    "responsibilities": [ { "title": "Post Instagram stories", "text": "…" }, { "title": "Message your WhatsApp groups", "text": "…" }, { "title": "Always use your code", "text": "…" } ],
    "steps": [ { "title": "Apply", "text": "…" } ],
    "storySteps": [ "Open @e_cell_mnit on Instagram and share…", "…" ],
    "faq": [ { "q": "Who can apply?", "a": "…" } ]
  },
  "links": {
    "programUrl": "https://esummit.ecellmnit.org.in/ca", "applyUrl": "https://esummit.ecellmnit.org.in/ca/apply",
    "dashboardUrl": "https://esummit.ecellmnit.org.in/ca/dashboard", "leaderboardUrl": "https://esummit.ecellmnit.org.in/ca/leaderboard"
  },
  "ambassador": {
    "code": "ASHA27",
    "link": "https://esummit.ecellmnit.org.in/r/ASHA27",
    "shareMessage": "Join me at E-Summit ’27, MNIT Jaipur (15–17 Jan 2027)! Sign up with my link: … (or use my code ASHA27)",
    "whatsappMessage": "E-Summit ’27 is coming to MNIT Jaipur on 15–17 January 2027: …\n\nSign up with my link: …\nor use my code ASHA27 when you sign up.",
    "stats": { "signups": 14, "passPeople": 6, "registrations": 21 },
    "rank": 3, "totalAmbassadors": 48,
    "inTopCount": true, "placesToTopCount": 0,
    "tiers": [],
    "currentTier": null, "nextTier": null,
    "people": [ { "name": "Priya S.", "joinedAt": "2026-11-25T08:00:00.000Z", "events": 2, "hasPass": true, "pending": false, "removed": false } ]
  }
}
```
**What to show for each `status`:**

| `status` | Show |
| :--- | :--- |
| `NONE` (never applied) | A "Become a Campus Ambassador" card: `program.tagline`, `program.topRewards`, `program.steps`. If `applicationsOpen`, an **Apply** button (the in-app form, §14.2); otherwise "Applications are closed right now". |
| `PENDING` | "Your application is under review", with a short summary of `application`. |
| `APPROVED` | The full CA section, below. `ambassador` is filled only for this status. |
| `REJECTED` / `REMOVED` | A short neutral line ("You're not part of the programme"). No reason is given and the user can't apply again, so no Apply button. |

**The approved CA section** (the website's CA dashboard, `links.dashboardUrl`, shows the same):
- **Code and link:** big `code` with Copy; `link` with Copy and Share (React Native `Share.share({ message: shareMessage })`).
- **WhatsApp:** a "Message your WhatsApp groups" card showing `whatsappMessage`, with Copy and "Open WhatsApp" (`whatsapp://send?text=` + URL-encoded message; fall back to `https://wa.me/?text=…`).
- **Instagram story:** `program.storySteps` as a numbered list.
- **Tasks:** `program.responsibilities` (posting stories and WhatsApp messages with their code is required).
- **Numbers:** `stats.passPeople` "bought a pass", `stats.registrations` "event registrations by your people", `stats.signups` "signed up with your code", and "#`rank` of `totalAmbassadors`" (`rank` is `null` before anyone counts: show "–").
- **Top 5 (`program.topCount`):** if `inTopCount`, "You're in the top 5 right now. Stay there until the programme ends to win."; otherwise "Climb `placesToTopCount` places to reach the top 5". Under it, `program.topRewards`. Use `program.topCount` rather than the number 5.
- **Milestone tiers:** only when `tiers` isn't empty: `currentTier`, and `nextTier` with `passesNeeded` / `registrationsNeeded`.
- **People:** `people` (short names only). `pending: true` = hasn't finished signing up yet (doesn't count yet); `removed: true` = removed by organisers (doesn't count).
- **Leaderboard** button → §14.4.

**Missing details (`missing`):** applicants and CAs who applied before the Instagram ID became required have `"missing": ["instagram"]`. When it isn't empty, show a one-time sheet "One detail missing: add your Instagram ID" when the app opens (with "Later", which asks again on the next launch), and a reminder in the CA section. Save with §14.3; once `missing` is empty, never ask again.

**Referral codes for everyone else** are entered on the onboarding form (`referralCode`, §4.3), and `GET /users/me` returns the code the user signed up with.

### 14.2 Apply — `POST /users/me/ambassador`
Bearer token required; onboarding complete; applications open; one application per person.
```json
{
  "college": "MNIT Jaipur", "yearOfStudy": "2nd year", "city": "Jaipur", "phone": "+91 98765 43210",
  "instagram": "@asha.v", "linkedin": "https://www.linkedin.com/in/asha", "motivation": "Why I want to be a CA (30+ characters)…"
}
```
| Field | Rules |
| :--- | :--- |
| `college` | required, 2–160 chars |
| `yearOfStudy` | optional, ≤ 40 chars |
| `city` | required, 2–80 chars |
| `phone` | required, 7–20 chars, digits, spaces and `+ - ( )` only |
| `instagram` | **required**: `@name`, `name` or a profile link (`instagram.com/name`). Saved and returned as `@name`. |
| `linkedin` | optional: a link (`https://…`) or a username, ≤ 200 chars |
| `motivation` | required, 30–2000 chars |

`201` → the same object as §14.1 (now `status: "PENDING"`). The organisers review it on the website; the user gets a notification (§13) and an email when approved.
Errors: `VALIDATION_ERROR` (`details.issues[].path` names the field), `ONBOARDING_REQUIRED`, `APPLICATIONS_CLOSED`, `ALREADY_APPLIED`, `RATE_LIMIT_EXCEEDED`.

### 14.3 Add a missing detail — `POST /users/me/ambassador/details`
Bearer token required; pending or approved CAs only.
```json
{ "instagram": "@asha.v" }
```
`200` → `{ "instagram": "@asha.v" }`. Then reload §14.1.
Errors: `VALIDATION_ERROR`, `NOT_AMBASSADOR` (404), `RATE_LIMIT_EXCEEDED`.

### 14.4 Leaderboard — `GET /ambassadors/leaderboard`
Bearer token required; **approved CAs only** (others get `403 NOT_AMBASSADOR`).
Since 1.27.0, organisers can exclude approved tracking-only CA accounts from the leaderboard. Their code still works and their own dashboard retains its real counts, but they have no rank and are absent from `rows`. The response fields are unchanged.
```json
{
  "topCount": 5,
  "rows": [
    { "rank": 1, "name": "Rahul Mehta", "college": "IIT Delhi", "tier": null, "isMe": false, "inTopCount": true }
  ]
}
```
Ranked by people who bought a pass, then their event registrations, then sign-ups. Equal numbers share a rank. **Numbers are never shown to other CAs**, only rank, name, college and tier. Highlight the `isMe` row and mark `inTopCount` rows "TOP 5".

---

## 15. Screens → endpoints

| App screen / feature | Endpoints | Notes |
| :--- | :--- | :--- |
| Sign up (email + password, or Google) | `POST /auth/register`, `POST /auth/google` | §2.7, §2.3 |
| Check your email / resend link | website link, `POST /auth/resend-verification` | §2.8 |
| Log in (email + password, or Google) | `POST /auth/login`, `POST /auth/google` | §2.9 |
| Forgot / reset password | `POST /auth/forgot-password` (+ website page) | §2.10 |
| Account: set / change password | `GET /users/me` (`hasPassword`), `POST /users/me/password` | §2.11 |
| Edit profile | `GET` + `POST /users/me/onboarding` | §4.2–4.3 |
| Continue with Apple (iPhone and Android) | `POST /auth/apple` | §2.12 |
| Profile: delete account | `GET` + `POST /users/me/delete` | §4.4 |
| Stay signed in / sign out | `POST /auth/token/refresh`, `/auth/logout` | §2.1 rules |
| Onboarding (profile form, referral code) | `GET` + `POST /users/me/onboarding` | §4 |
| Profile page | `GET /users/me`, `GET /users/me/passes`, `GET /users/me/ambassador` | "Buy your pass" when `hasActivePass` is false |
| Home | `GET /events?track=main`, `/speakers`, `/investors`, `/sponsors`, `/testimonials`, `GET /users/me/passes` | Track filter §6.0 |
| Events list and schedule | `GET /events` | Group by day of `date`; `dateTba` events go to "Coming soon" |
| Event details, register, cancel | `GET /events/{slug}`, `GET /events/{slug}/participation`, `POST`/`DELETE /events/{slug}/register` | §3, §12.1–12.2 |
| Teams (create, join, leave, remove) | `POST /events/{slug}/teams`, `/teams/join`, `/teams/leave`, `/teams/remove-member` | §5.2 |
| Submissions (PPT/PDF, links) | `POST /events/{slug}/submission/init`, `/complete`, `/link` | §5.3–5.4 |
| School Track | `GET /schools`, `GET /events?track=schools`, `/speakers?track=schools` … | §5.1, §6.0 |
| Speakers / investors / sponsors / gallery / testimonials | `GET /speakers`, `/investors`, `/sponsors`, `/gallery`, `/testimonials` | §6 |
| Map tab (campus places, open in Google Maps) | `GET /locations` | §6.5 |
| App team's panel for app-only data (App data permission) | `GET /app-admin/access`, `/app-admin/locations` | §7A, `app-data-guide.md` |
| Startups | `GET /startups` | §12.3 |
| Organising team | `GET /team` | §12.4 |
| Passes (catalog) | `GET /passes` | "Buy on website" opens `buyUrl` |
| My passes | `GET /users/me/passes` | Cache for offline |
| My entry QR (profile / My Summit) | `GET /users/me/entry-qr` | §18.1; cache for offline |
| Scanner (only when `canScan`) | `GET /scanner/access`, `POST /scanner/scan`, `GET /scanner/people`, `POST /scanner/mark`, `POST /scanner/undo`, `GET /scanner/entries` | §18 |
| Scanner: give a pass (only when `canIssuePasses`) | `GET /scanner/passes`, `GET /scanner/passes/person`, `POST /scanner/passes/quote`, `/give`, `/take-back` | §18.8 |
| Hostel bed | `GET /users/me/accommodation` | Hide when `null` |
| Notifications | `GET /users/me/notifications`, `POST /users/me/notifications/read` | Poll on open; no push |
| Campus Ambassador (profile) | `GET`/`POST /users/me/ambassador`, `POST /users/me/ambassador/details`, `GET /ambassadors/leaderboard` | §14 |
| Influencer Summit: vote (categories, creators, my votes, results) | `GET /influencers/categories`, `GET /influencers/categories/{slug}`, `POST /influencers/votes`, `DELETE /influencers/votes/{categorySlug}` | §16; shown only while `program.voting` isn't `CLOSED` or results are published |
| Influencer Summit: apply as a creator (event page), my voting link | `GET /events/{slug}/participation`, `POST`/`DELETE /events/{slug}/register`, `GET /users/me/influencer` | §16.5–16.6 |
| Opening a creator's share link (`/v/{slug}`) | the link opens the website; optionally deep-link to the category | §16.7 |
| Contact us | `GET /contact`, `POST /contact` | §17 |
| Terms, privacy | open `https://esummit.ecellmnit.org.in/terms`, `/privacy` in the browser | No API |
| Admin | none | Organisers use the website (§7); the scanner is the exception (§18) |

---

## 16. Influencer Summit voting (since 1.11.0)

The Influencer Summit is an E-Summit event where **creators** (Instagram, YouTube and other platforms) take part and **participants vote** for them. It is a **normal event** (it appears in `GET /events`) with `feature: "INFLUENCER_SUMMIT"`. Creators apply **by registering for it**, from its event page (§16.6). The organisers create the categories (about 10, e.g. Tech, Fashion, Finance) and approve each creator into one category, in that event's pages on the website's admin panel.

**The rules (enforced by the server; the app only shows them):**
- **One vote per category.** Each person can vote for one creator in **every** category (10 categories = up to 10 votes, one in each).
- **Changing is allowed** until voting closes: voting for someone else in the same category **moves** the vote. A vote can also be taken back.
- **Who can vote:** any signed-in account with a **verified email** and a **completed profile**.
- **Creators can't vote.** Anyone with a pending or approved creator application gets `INFLUENCER_CANNOT_VOTE`. Votes cast before applying are deleted when they apply.
- **Counts are secret** until the organisers publish the results: before that, `votes`, `rank` and `results` are `null`.
- Voting is open only when the organisers switch it on, optionally between two dates (`program.voting`: `OPEN`, `SOON` before the opening date, `CLOSED`).

### 16.1 Shared objects

**`program`** (in §16.2 and §16.3):
```json
{
  "applicationsOpen": true,
  "voting": "OPEN",
  "votingOpensAt": null,
  "votingClosesAt": "2027-01-10T18:29:00.000Z",
  "resultsPublished": false,
  "event": { "slug": "influencer-summit", "title": "Influencer Summit", "url": "https://esummit.ecellmnit.org.in/events/influencer-summit" },
  "voteUrl": "https://esummit.ecellmnit.org.in/vote",
  "applyUrl": "https://esummit.ecellmnit.org.in/events/influencer-summit",
  "tagline": "Vote for your favourite creators at E-Summit ’27…",
  "rules": [ "Sign in to vote. You need a verified email and a completed profile.", "…" ]
}
```
`event` is the Influencer Summit event (`null` when there is none or it is hidden). `applicationsOpen` is `true` while that event's registration is open; `applyUrl` is its event page (`null` with no event). In the app, "Apply to take part" opens that event's screen (§16.6).

**`me`** (in §16.2 and §16.3; works signed out too):
```json
{ "signedIn": true, "canVote": true, "block": null, "blockMessage": null, "votedCount": 3, "categoryCount": 10 }
```
`block` says why the person can't vote right now, with `blockMessage` ready to show:

| `block` | Show |
| :--- | :--- |
| `null` | Vote buttons |
| `VOTING_CLOSED` | "Voting isn't open right now" (no buttons) |
| `SIGN_IN` | "Log in to vote" → sign-in, then back to the same screen |
| `EMAIL_NOT_VERIFIED` | "Verify your email to vote" with "Resend the link" (§2.8) |
| `ONBOARDING` | "Please complete your profile to vote" → onboarding form (§4) |
| `INFLUENCER` | "Creators taking part in the Influencer Summit can't vote." (no buttons) |

**Creator (`influencer`) object:**
```json
{
  "id": "cm4…",
  "slug": "riya-tech",
  "displayName": "Riya Tech",
  "bio": "Honest phone and laptop reviews every week.",
  "photoUrl": "https://…/photo.webp",
  "platforms": [
    { "platform": "YOUTUBE", "name": null, "handle": "@riyatech", "url": "https://www.youtube.com/@riyatech", "followers": "120K", "label": "YouTube", "audience": "subscribers" },
    { "platform": "INSTAGRAM", "name": null, "handle": "@riya.tech", "url": "https://www.instagram.com/riya.tech/", "followers": "45K", "label": "Instagram", "audience": "followers" }
  ],
  "shareUrl": "https://esummit.ecellmnit.org.in/v/riya-tech",
  "votes": null,
  "rank": null
}
```
- **`platforms[0]` is their main platform:** show it under the name, e.g. "YouTube · @riyatech · 120K subscribers" (`label`, `handle` if not null, `followers` + `audience` if not null), opening `url`. Show the others as small links. `platform` is one of `INSTAGRAM`, `YOUTUBE`, `X`, `LINKEDIN`, `FACEBOOK`, `SNAPCHAT`, `THREADS`, `MOJ_JOSH`, `OTHER` (for `OTHER`, `label` is the name they typed). Show text labels, not brand logos.
- **`photoUrl` may be `null`:** show their initials (first letters of the first and last word of `displayName`) on the brand gradient, as the website does.
- `votes` and `rank` are `null` until results are published; then the list is ordered by `rank` (equal votes share a rank: 1, 1, 3).
- Before results, creators come in an order that is **different for each person and changes daily**, so nobody gets an advantage from being listed first. Don't re-sort them (e.g. alphabetically).

### 16.2 Categories — `GET /influencers/categories`
Bearer token optional (with it, `me` and `myVote` are filled in). Lists the switched-on categories that have at least one creator.
```json
{
  "program": { "…": "§16.1" },
  "me": { "signedIn": true, "canVote": true, "block": null, "blockMessage": null, "votedCount": 1, "categoryCount": 3 },
  "categories": [
    {
      "id": "cm5…",
      "slug": "tech",
      "name": "Tech & Gadgets",
      "description": "Reviews, coding and everything gadgets.",
      "url": "https://esummit.ecellmnit.org.in/vote/tech",
      "influencerCount": 3,
      "preview": [ { "displayName": "Riya Tech", "photoUrl": null } ],
      "myVote": { "influencerId": "cm4…", "displayName": "Riya Tech" },
      "results": null
    }
  ]
}
```
- **Screen:** the "Vote" screen: a progress line "You've voted in `votedCount` of `categoryCount` categories", then one card per category (name, description, up to 4 faces from `preview`, "`influencerCount` creators", and "Your vote: …" or "Not voted yet"). Tapping a card opens §16.3.
- `results` (after publishing): the top 3, `[ { "rank": 1, "votes": 128, "influencer": { "id", "slug", "displayName", "photoUrl" } } ]`. Show them on the card instead of the vote button.
- With no categories (nothing set up yet), show "Voting opens soon".

### 16.3 One category — `GET /influencers/categories/{slug}`
Bearer token optional. `404 NOT_FOUND` when the category doesn't exist, is switched off or has no creators.
```json
{
  "program": { "…": "§16.1" },
  "me": { "…": "§16.1" },
  "category": { "id": "cm5…", "slug": "tech", "name": "Tech & Gadgets", "description": "…", "url": "https://esummit.ecellmnit.org.in/vote/tech" },
  "myVote": "cm4…",
  "influencers": [ { "…": "creator object, §16.1" } ],
  "categories": [ { "slug": "tech", "name": "Tech & Gadgets", "voted": true }, { "slug": "fashion", "name": "Fashion", "voted": false } ]
}
```
- **Screen:** category pills at the top (`categories`, a tick on `voted`), then one card per creator: photo or initials, name, main platform, other platforms, bio, and a button:
  - `myVote` is this creator → "✓ Voted" + "Take back my vote" (§16.4 DELETE).
  - Another creator has `myVote` → "Vote instead" (moves the vote).
  - No vote here → "Vote".
  - `me.canVote` is `false` → no button; show `me.blockMessage` once at the top (§16.1 table).
- After voting, offer "Next category" (the next one in `categories` without `voted`).
- **Share:** a "Share" action per creator (`Share.share({ message: shareUrl })`).

### 16.4 Vote, change, take back
**Vote or change — `POST /influencers/votes`** (Bearer):
```json
{ "influencerId": "cm4…" }
```
`200` → `{ "category": { "slug": "tech", "name": "Tech & Gadgets" }, "myVote": { "influencerId": "cm4…", "displayName": "Riya Tech" } }`. If the person already voted in that category, the vote **moves** to this creator (still one vote). Reload §16.3 (or update locally).

**Take back — `DELETE /influencers/votes/{categorySlug}`** (Bearer): `200` → `{ "removed": true }` (`false` when there was no vote).

Errors: `UNAUTHORIZED` (401), `EMAIL_NOT_VERIFIED`, `ONBOARDING_REQUIRED`, `INFLUENCER_CANNOT_VOTE`, `VOTING_CLOSED` (all 403), `NOT_FOUND` (404: the creator or category isn't in the vote, e.g. just removed: reload), `RATE_LIMIT_EXCEEDED` (429: 30 votes / 10 min).

### 16.5 My creator page — `GET /users/me/influencer`
Bearer token required. Works for everyone; `status` tells the app what to show.
```json
{
  "status": "APPROVED",
  "applicationsOpen": true,
  "voting": "OPEN",
  "categories": [ { "id": "cm5…", "slug": "tech", "name": "Tech & Gadgets", "description": "…" } ],
  "application": {
    "displayName": "Riya Tech", "bio": "…", "photoUrl": null,
    "platforms": [ { "…": "§16.1" } ],
    "preferredCategory": { "id": "cm5…", "name": "Tech & Gadgets" },
    "appliedAt": "2026-12-05T10:00:00.000Z", "reviewedAt": "2026-12-06T09:00:00.000Z"
  },
  "influencer": {
    "slug": "riya-tech",
    "category": { "slug": "tech", "name": "Tech & Gadgets" },
    "shareUrl": "https://esummit.ecellmnit.org.in/v/riya-tech",
    "shareMessage": "I'm in the Tech & Gadgets category at the E-Summit ’27 Influencer Summit, MNIT Jaipur. Vote for me here: https://…/v/riya-tech",
    "storyText": "Vote for me in Tech & Gadgets at the E-Summit ’27 Influencer Summit! Link below."
  }
}
```

| `status` | Show |
| :--- | :--- |
| `NONE` | If `applicationsOpen`: "Are you a creator? Apply to take part" → the Influencer Summit event screen (`event.slug`, §16.6). Otherwise nothing (or "Applications are closed"). |
| `PENDING` | "Your application is under review. You'll get an email and a notification." Note: they can't vote now. They can withdraw by cancelling the registration (§12.2). |
| `APPROVED` | "You're in: `influencer.category.name`", their voting link with Copy / Share / WhatsApp (`shareMessage`), and story steps using `storyText`. `influencer` is filled only for this status. |
| `REJECTED` | "Your application wasn't selected this time." They **can** vote. No Apply button (one application per account). |
| `REMOVED` | "You're no longer part of the Influencer Summit vote." No link. |

`categories` is the list for the application form's category picker. `event` (`{ slug, title, url }` or `null`) is the Influencer Summit event. This endpoint is read-only: applying is §16.6.

### 16.6 The event box and applying — `GET /events/{slug}/participation`, `POST /events/{slug}/register`
The Influencer Summit's event screen keeps its description and documents; only the **action area** changes. Its participation (§5.1) carries `influencerSummit`:
```json
{
  "signedIn": true, "onboardingCompleted": true, "registered": false,
  "event": { "registrationOpen": true, "…": "§5.1" },
  "influencerSummit": {
    "status": "NONE",
    "application": null,
    "influencer": null,
    "categories": [ { "id": "cm5…", "slug": "tech", "name": "Tech & Gadgets", "description": "…" } ],
    "vote": { "state": "OPEN", "opensAt": null, "closesAt": "2027-01-10T18:29:00.000Z", "resultsPublished": false, "votedCount": 2, "categoryCount": 10, "url": "https://esummit.ecellmnit.org.in/vote" }
  }
}
```
`status`, `application` and `influencer` are as in §16.5.

**The action area, top part (by `status`):**

| Condition | Show |
| :--- | :--- |
| Signed out | "Log in to apply" and "Create account" |
| Profile not completed | "Complete your profile" → onboarding (§4) |
| `NONE`, `event.registrationOpen` | **Apply as an influencer** → opens the apply form (a sheet / modal) |
| `NONE`, registration closed | "Creator applications are closed." |
| `PENDING` | "Application received. We'll email you once the team has reviewed it." and **Withdraw application** (`DELETE /events/{slug}/register` after a confirm, §12.2) |
| `APPROVED` | "You're in: {category}", the voting link (`influencer.shareUrl`) with Copy, Share on WhatsApp (`shareMessage`) and copy-the-message (`storyText` for stories) |
| `REJECTED` | "Your application wasn't selected this time." |
| `REMOVED` | "You're no longer part of the Influencer Summit vote." |

**The action area, bottom part (the Vote button, from `vote`):** `OPEN` → **Vote now** (or **Continue voting** when `votedCount > 0`, with "You've voted in X of Y categories"; for a creator taking part, **See the vote**) → the Vote screen (§16.2). `SOON` → "Voting opens on {opensAt}". `resultsPublished` → **See the results**. Otherwise nothing.

**Applying:** `POST /events/{slug}/register` (Bearer; profile completed; registration open; **one application per account**) with:
```json
{
  "influencer": {
    "displayName": "Riya Tech",
    "bio": "Honest phone and laptop reviews every week, in Hindi and English.",
    "preferredCategoryId": "cm5…",
    "platforms": [
      { "platform": "YOUTUBE", "value": "@riyatech", "followers": "120K" },
      { "platform": "INSTAGRAM", "value": "https://instagram.com/riya.tech" },
      { "platform": "OTHER", "name": "Josh", "value": "https://share.myjosh.in/profile/…" }
    ]
  }
}
```

| Field | Rules |
| :--- | :--- |
| `influencer.displayName` | required, 2–80 chars: the name they create under (channel or page name) |
| `influencer.bio` | required, 20–500 chars: shown on their voting card |
| `influencer.preferredCategoryId` | **required** while any category exists: an `id` from `categories`, the category they want to be voted in. Approval places them there unless the organisers pick another. |
| `influencer.platforms` | **1 to 5 entries; the first is their main platform.** No two of the same platform (except `OTHER`). |
| `platforms[].platform` | `INSTAGRAM`, `YOUTUBE`, `X`, `LINKEDIN`, `FACEBOOK`, `SNAPCHAT`, `THREADS`, `MOJ_JOSH` or `OTHER` |
| `platforms[].value` | their **account ID or link**: Instagram, X, Threads: `@name`, `name` or a profile link; YouTube: `@handle` or a channel link; Snapchat: username or link; LinkedIn, Facebook: a profile or page link; Moj/Josh and Other: any link. Links may be typed without `https://` and are saved as `https`; for the named platforms they must be on that platform's site. The server cleans them up (e.g. an Instagram link becomes `@name` plus `https://www.instagram.com/name/`). |
| `platforms[].name` | required for `OTHER`: the platform's name (≤ 40 chars) |
| `platforms[].followers` | optional: a number with an optional `K`, `M`, `L` (lakh) or `B`, e.g. `45K`, `1.2M`, `12,000`, `5L+` |

**The form (same steps as the website's pop-up, one step at a time with Next and Back):** 1. Your details: name and about your content; 2. Your platforms: "Where do you create content?": checkboxes for the platforms; for each ticked one, a field for the account ID or link (with the hint above as placeholder) and an optional followers field; for Other also its name; a "My main platform" radio; 3. Your category: one card per category; the creator picks the one they want to be voted in, and approval places them there by default (the organisers can still change it). **Send the main platform first.** No photo upload: the organisers add the photo. Show errors inside the form; on success close it and reload the participation.

`201` → the registration (§3.4). The user is registered for the event with a **pending** application; any votes they had cast are deleted. They get one notification (§13) and email ("application received", not "registered"), and another when approved (with their link) or not selected.
Errors: `VALIDATION_ERROR` (`details.issues[].path` names the field, under `influencer`; a problem with a platform, e.g. a link on the wrong site or the same platform twice, comes with a message naming the platform: show `message`), `INFLUENCER_DETAILS_REQUIRED`, `ONBOARDING_REQUIRED`, `REGISTRATION_CLOSED`, `ALREADY_REGISTERED`, `ALREADY_APPLIED`, `EVENT_FULL`, `NOT_ELIGIBLE`, `RATE_LIMIT_EXCEEDED`. Creating or joining a team on this event is refused (`INDIVIDUAL_ONLY`).

### 16.7 Share links — `https://esummit.ecellmnit.org.in/v/{slug}`
Each approved creator gets a short link (`shareUrl`) to post on their platforms. It opens the website's category page with that creator highlighted (`/vote/{category}?i={slug}`). If the app supports universal / app links for the website domain, it may open `/v/{slug}` and `/vote/{category}` in the app: load §16.3 and scroll to the creator whose `slug` matches `i`. Otherwise leave these links to the browser.

### 16.8 Where the app shows the vote
- **Home:** while `program.voting` is `OPEN`, a "Vote for your favourite creators" card (a few faces, "N categories", **Vote now** → §16.2). Hide it otherwise. Call §16.2 when Home loads.
- **The Influencer Summit's event screen** (`feature: "INFLUENCER_SUMMIT"`): the action area from §16.6: apply / status on top, the Vote button below. Other events are unchanged.
- **Profile:** a small "Influencer Summit" row linking to §16.5 for people who applied (status not `NONE`).
- **Results:** when `program.resultsPublished` is `true`, the Vote screen shows the top 3 of each category (`results`) and the category screen shows `votes` and `rank`.

## 17. Contact us (since 1.11.0)

The same contact form as the website's `/contact`. Messages go to the organisers' inbox in the admin panel (and to their email); the sender gets a short "we got your message" email.

### 17.1 Topics and team — `GET /contact`
Public. `data.topics`: `[{ "key": "EVENTS", "label": "Events and registration" }, …]`. Show the labels in a picker and send the `key`. Load them from here; don't hard-code them.

`data.people` (since 1.12.0): team members visitors can reach, managed in the admin panel, in display order:
```json
[{ "id": "cm…", "name": "Neha Sharma", "roleTitle": "Sponsorship lead", "photoUrl": "https://…",
   "email": "neha@…", "phone": null, "linkedinUrl": null, "category": "Sponsorship", "level": "HEAD" }]
```
Only `id` and `name` are always set. **Show only the details that aren't `null`**: email → open the mail app, phone → WhatsApp (`https://wa.me/<digits>`, add 91 to a 10-digit number; the website shows only a WhatsApp button, a Call button is optional), LinkedIn → open the link. With no people, leave the section out.

`category` (since 1.17.0): the heading the person sits under, e.g. `"Overall Coordinators"`, `"Sponsorship"`, `"Technical"`, or `null`. Group people by it (ignoring letter case and extra spaces), in the order each category's first person appears; people with `null` go under "Our team".

`level` (since 1.22.0): `"HEAD"` or `"MANAGER"`. In each category show the heads' cards first (full size), then **all its managers in a row of smaller cards just below** (same card at about 2/3 the size; on a phone one per line, a bit narrower than a head's). Keep the list order within heads and within managers. A category may have only managers.

### 17.2 Send — `POST /contact`
Public; the Bearer token is **optional**. When it's sent, the message is linked to the account, and `email` is ignored: replies go to the account's email.

| Field | Rules |
| :--- | :--- |
| `name` | required, 2–100 characters |
| `email` | required when not signed in; a valid address (max 254) |
| `phone` | optional, 7–15 digits (`+`, spaces, brackets and dashes allowed) |
| `topic` | required, a `key` from §17.1 |
| `message` | required, 10–3000 characters |

`201` → `{ "sent": true, "replyTo": "riya@example.com" }`: show "Message sent. We've emailed a confirmation to {replyTo}." Errors: `VALIDATION_ERROR` (show `message` next to the form), `RATE_LIMIT_EXCEEDED` ("You've sent several messages already. Please wait a while before sending another."). Signed in: pre-fill the name and phone from `GET /users/me` and show the account email read-only.

## 18. Entry QR and scanner (since 1.19.0)

Every account has **one entry QR**. It is the person's ticket at the **gate** (checked against their pass) and at **each event** (checked against their registration). Organisers and volunteers scan it with the website scanner (`/scan`) or with **the app's scanner screen**, which has everything the website scanner has.

**The website makes every QR; the app never makes one.** `GET /users/me/entry-qr` makes it the first time it is asked for (also for accounts created in the app) and returns the same QR after that.

### 18.1 My entry QR — `GET /users/me/entry-qr`
Bearer token required (the user doesn't need to be onboarded).
```json
{ "text": "ESUMMIT27:Xb3k…", "png": "data:image/png;base64,iVBOR…", "svg": "<svg …>…</svg>" }
```
- Show `png` as an image (`<Image source={{ uri: png }} />`, at least 240 × 240, on white, screen brightness up if you can), or draw `text` with any QR library. Don't change `text`.
- Cache the last response so the QR also works offline. It never changes, so fetch it once after sign-in and on pull-to-refresh.
- Where to show it (as on the website): a small copy in the corner of the pass card on My summit; tapping it opens the QR big in a pop-up with the note "Show this QR at the gate and at every event you're in. Everyone in a team is scanned with their own QR. Don't share it." (`mobile-app-guide.md` §7).
- The QR is for entry only. It holds a random code, not the person's details.

### 18.2 Who may scan — `GET /scanner/access`
Bearer token required.
```json
{ "canScan": true,
  "canIssuePasses": true,
  "modes": [
    { "mode": "GATE", "eventId": null, "label": "Gate" },
    { "mode": "EVENT", "eventId": "cm…", "label": "Founders' 10", "slug": "esummit27-founders-10", "track": "MAIN" }
  ] }
```
- **Show the Scanner screen only when `canScan` is `true`.** Scanners are every E-Summit admin (any role) and the volunteers that full admins add in Admin → Scanner access. Nobody else can scan; every scanner endpoint checks this on the server.
- `canIssuePasses` (since 1.21.0): `true` for scanner volunteers and for admins with the "Manage passes" permission. Show **Give a pass** (§18.8) only when it is `true`.
- `modes` (empty when `canScan` is `false`): the gate first, then every visible E-Summit event in the site's order. Show them in a dropdown ("Gate entry", "Event: Founders' 10"). Load them each time the screen opens; remember the last choice on the device.

### 18.3 Scan — `POST /scanner/scan`
Bearer token + scanner. Body: `{ "mode": "GATE", "code": "<what the camera read>" }` or `{ "mode": "EVENT", "eventId": "cm…", "code": "…" }`. Send exactly what the camera read, even if it doesn't look like an E-Summit QR: the server says so.

A refusal is a normal answer (`200`, `result: "DENIED"`), not an error:
```json
{
  "result": "ALLOWED",
  "reason": null,
  "message": "Entered. Their pass covers 15 Jan, 16 Jan, 17 Jan: no scan needed on those days.",
  "person": { "id": "cm…", "name": "Riya Sharma", "college": "MNIT Jaipur", "photoUrl": null, "email": "ri••••@gmail.com" },
  "entry": { "id": "cm…", "kind": "GATE", "at": "2027-01-15T04:12:00.000Z", "method": "SCAN", "reason": null, "markedBy": "Asha" },
  "pass": { "name": "E-Summit pass", "days": ["2027-01-15", "2027-01-16", "2027-01-17"] },
  "team": null
}
```
- **Show a big green screen for `ALLOWED`, red for `DENIED`**, with `message` (ready to show) and the person's name, college and photo, so the volunteer can compare with their ID. Play a sound or vibrate (one short buzz for allowed, two for denied).
- `person` is `null` only for `UNKNOWN_QR`. `email` is masked on purpose.
- `entry` is the entry that was made (allowed) or the earlier one (`ALREADY_ENTERED` / `ALREADY_IN`); it is what Undo (§18.5) needs. When `entry.method` is `MANUAL`, also show `entry.reason` and `entry.markedBy`.
- `pass` (gate only): the pass that was used. `team` (events, team registrations): `{ "name": "Team Rocket", "membersIn": 2, "membersTotal": 4 }`; show "Team Rocket: 2 of 4 in".

**`reason` values** (always with a ready `message`):

| Mode | `reason` | When |
| :--- | :--- | :--- |
| both | `UNKNOWN_QR` | Not an E-Summit entry QR (another QR, or an old or made-up code). |
| Gate | `ALREADY_ENTERED` | They already entered today, or on an earlier day with a pass that also covers today. |
| Gate | `PASS_NOT_TODAY` | They have a pass, but not for today (the message names its days). |
| Gate | `NO_PASS` | No active E-Summit pass on the account. |
| Event | `ALREADY_IN` | Already scanned in at this event. |
| Event | `NOT_REGISTERED` | Not registered for this event. |
| Event | `NOT_QUALIFIED` | Registered, but hasn't qualified for the event's on-campus round. |
| Event | `TEAM_DISQUALIFIED` | Their team is disqualified. |
| Event | `NO_EVENT_PASS` | (since 1.21.0) The event needs its own pass (e.g. Genisys and the Genisys team pass) and they don't hold it. |
| Event | `EVENT_PASS_ONLY` | (since 1.21.0) Their only pass is another event's pass (e.g. the Genisys team pass at any other event). |

**Gate rules:** any active E-Summit pass works (bought online or given by the organisers), on the days it is valid for (India time); an event pass with no days of its own works on its event's date(s). **One scan uses the pass for all its days:** someone with a 3-day pass is scanned once on the first day and is "already entered" on the other days; someone with a day-1 pass can enter only on day 1. **Event rules:** registered for the event (alone or in a team), and, for events with rounds, qualified for the on-campus round. Since 1.21.0: an event that has its own pass (today only Genisys) also needs that pass (`NO_EVENT_PASS`), and someone whose only pass is another event's pass is refused at other events (`EVENT_PASS_ONLY`). People with no pass at all can still enter events (the gate checks passes). Each team member is scanned with their own QR. Scanning someone again is refused in both modes.

**Camera loop (do this exactly, or one person gets several scans):** check a QR **once while it stays in view**. Check the same QR again only after it has been out of view for about 3 seconds. Don't scan while a reason box (§18.4–18.5) is open, and when it closes treat the QR still in view as already seen. Send one request at a time. Errors: `VALIDATION_ERROR` (event mode without `eventId`), `NOT_FOUND` (event hidden or gone: reload §18.2), `NOT_SCANNER`, `RATE_LIMIT_EXCEEDED`.

### 18.4 Find someone and mark them present by hand
For emergencies (phone dead, QR won't scan). **Marking by hand skips the rules** (pass, registration, qualification) and needs a reason, which is saved with the scanner's name and shown in the admin panel.

`GET /scanner/people?mode=GATE&q=riya` (or `mode=EVENT&eventId=…`): up to 10 people, `q` at least 2 characters. A full email address finds any account; a part of a name or email searches E-Summit people only (for an event: its registrants; at the gate: pass holders, event registrants and people who have opened their QR).
```json
{ "people": [ { "person": { …as in 18.3 }, "status": "NO_PASS", "entry": null } ] }
```
`status` at the gate: `ALREADY_ENTERED`, `HAS_PASS_TODAY`, `PASS_NOT_TODAY`, `NO_PASS`; at an event: `ALREADY_IN`, `CAN_ENTER`, `NOT_REGISTERED`, `NOT_QUALIFIED`, `TEAM_DISQUALIFIED`, `NO_EVENT_PASS`, `EVENT_PASS_ONLY` (the last two since 1.21.0). `entry` is set when they're already in. Show a "Mark present" button when `entry` is `null`, and (when `canIssuePasses`) "Give a pass" for `NO_PASS`, `PASS_NOT_TODAY`, `NO_EVENT_PASS`, `EVENT_PASS_ONLY`, "Passes" for the others (§18.8).

`POST /scanner/mark` `{ "mode": "GATE", "userId": "cm…", "reason": "Phone battery dead, ID checked" }` (or with `"mode": "EVENT", "eventId"`). `reason` 3–300 characters. `201` → `{ "person": {…}, "entry": {…, "method": "MANUAL"} }`; show it like an allowed scan ("Marked in"). At the gate it is for today. Errors: `ALREADY_ENTERED` (409: already in; show `message`), `VALIDATION_ERROR`, `NOT_FOUND`, `NOT_SCANNER`.

### 18.5 Undo a wrong entry — `POST /scanner/undo`
`{ "kind": "GATE", "id": "<entry.id>", "reason": "Scanned the wrong person" }` (`kind` and `id` from any `entry` object). `reason` 3–300 characters. → `{ "undone": true }`. The entry is removed (a gate pass can be used again) and the undo is recorded with the reason. Errors: `NOT_FOUND` (already undone), `VALIDATION_ERROR`, `NOT_SCANNER`. Offer Undo on the result card and on the recent list.

### 18.6 Who's in — `GET /scanner/entries`
`?mode=GATE[&day=2027-01-15]` (default today, India time) or `?mode=EVENT&eventId=…`, plus optional `q` (name or email), `page`, `limit` (≤ 100, default 50). Newest first.
```json
{ "day": "2027-01-15", "total": 412,
  "counts": { "byDay": [ { "day": "2027-01-15", "entered": 412 } ] },
  "entries": [ { "id": "cm…", "kind": "GATE", "at": "…", "method": "SCAN", "reason": null, "markedBy": "Asha",
                 "person": { … }, "pass": "E-Summit pass" } ] }
```
For an event: `{ "event": { "id", "title" }, "total", "counts": { "in": 37, "registered": 52 }, "entries": [ … no "pass" ] }`. On the scanner screen show the count line ("412 entered today" / "37 of 52 registered are in") and the last 10 entries with Undo.

### 18.7 Building the scanner screen
- Camera: `expo-camera` (`CameraView` with `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}` and `onBarcodeScanned`), back camera. Ask for camera permission with a clear reason; if refused, show how to allow it and keep the "Find the person" search working.
- Top: the mode dropdown (§18.2) and the count line. Middle: the camera with a square frame and "Point the camera at the QR" / "Checking…". Below: the result card (§18.3), "Can't scan? Find the person" (§18.4), recent entries (§18.6).
- When the mode changes, clear the result and the search.
- No offline scanning: every scan needs the server, so two gates never let the same person in twice. Show "No connection, try again" on network errors.

### 18.8 Give a pass at the scanner (since 1.21.0)
Only when `canIssuePasses` (§18.2). For someone who paid at the desk (cash, UPI to the organisers) or gets a free pass. **Every pass given is recorded with the scanner's name, counts in the stock, and the person gets an email and a notification.** Rules are on the server; the app only shows what it answers.

**Where:** a **Give a pass** button on a red result with `reason` `NO_PASS`, `PASS_NOT_TODAY`, `NO_EVENT_PASS` or `EVENT_PASS_ONLY` (§18.3), and on people found by search (§18.4). It opens a sheet; pause the camera while it is open (as for a reason box).

`GET /scanner/passes` → what can be given (load when the Scanner screen opens):
```json
{ "canIssue": true, "canTakeBackAny": false,
  "passTypes": [
    { "id": "cm…", "name": "E-Summit pass", "price": 499, "perTeam": false, "event": null,
      "days": ["2027-01-15", "2027-01-16", "2027-01-17"], "status": "ON_SALE", "hidden": false, "left": 412 },
    { "id": "cm…", "name": "Genisys team pass", "price": 1200, "perTeam": true, "event": { "id": "cm…", "title": "Genisys" },
      "days": ["2027-01-16"], "status": "ON_SALE", "hidden": true, "left": 3 }
  ] }
```
`price` in rupees; `left` = stock left (`null` = no limit, `0` = sold out: disable it). Any of these can be given, also hidden or not-on-sale ones. Pre-select the pass whose `event.id` is the event being scanned; at the gate, the first `ON_SALE` pass with no `event`.

`GET /scanner/passes/person?userId=cm…` → the person's active passes: `{ "passes": [ { "name", "days", "orderNumber": "ES27-…", "byHand": true, "canTakeBack": true } ] }`. Show them at the top of the sheet, with **Take back** where `canTakeBack` is `true` (volunteers: only passes they gave; admins with "Manage passes": any given by hand).

`POST /scanner/passes/quote` `{ "passTypeId", "userId", "code"?: "RAHUL27" }` → nothing is saved; call it when the pass or code changes:
```json
{ "pass": { "id": "cm…", "name": "Genisys team pass", "price": 1200, "perTeam": true, "days": ["2027-01-16"] },
  "team": { "name": "Team Nova", "members": 3 },
  "holders": ["Riya Sharma", "Aman Gupta", "Kabir Jain"],
  "code": { "code": "RAHUL27", "label": "10% off", "ambassador": true },
  "discount": 120, "amount": 1080 }
```
- Show "Price ₹1,200 · code RAHUL27 (10% off, Campus Ambassador): −₹120 · to pay ₹1,080". Put `amount` in the amount box (the volunteer can change it).
- **Team pass** (`perTeam`): it goes to the person's **whole team** for that event; show `team` and `holders` ("All 3 members get it"). When the person isn't registered or not in a team for that event: `400 VALIDATION_ERROR` with the reason in `message`; when a member already has it: `409 ALREADY_HAS_PASS`.
- A bad code → `400 PROMO_INVALID` with the reason in `message` ("That code has expired.", "Campus Ambassadors can't use their own code." …): show it under the code box and quote again without the code.

`POST /scanner/passes/give` `{ "passTypeId", "userId", "amount": 1080, "code"?: "RAHUL27", "reference"?: "UPI 4021…", "reason": "Paid cash at the desk" }`:
- `amount` in rupees (0 = free, at most 2 decimals), `reference` optional (≤ 100), `reason` 3–300. `201` →
```json
{ "orderNumber": "ES27-K7M2QX9A", "pass": { "name": "Genisys team pass", "days": ["2027-01-16"], "event": "Genisys" },
  "team": { "name": "Team Nova" }, "holders": [ { "id": "cm…", "name": "Riya Sharma" }, … ], "amount": 1080, "discount": 120 }
```
- Show "Given: Genisys team pass to Team Nova (3 people, ES27-K7M2QX9A)". **If the sheet was opened from a scan, send that QR to `POST /scanner/scan` again at once** so they are let in (the result turns green). From search, reload the search.
- Errors: `CANNOT_ISSUE_PASSES` (403), `PASS_SOLD_OUT` (409), `ALREADY_HAS_PASS` (409: they, or someone in the team, already hold it), `PROMO_INVALID` (400), `NOT_FOUND`, `VALIDATION_ERROR`, `NOT_SCANNER`, `RATE_LIMIT_EXCEEDED`.

`POST /scanner/passes/take-back` `{ "orderNumber": "ES27-…", "reason": "Given to the wrong person" }` → `{ "orderNumber", "holders": 3 }`. Ask for a reason (3–300) and say "A team pass is taken back from the whole team. Money paid outside isn't refunded here." Entries already made stay. Errors: `FORBIDDEN` (403: a volunteer taking back a pass someone else gave), `ALREADY_TAKEN_BACK` (409), `VALIDATION_ERROR` (400: not a pass given by hand, or no reason), `NOT_FOUND`, `CANNOT_ISSUE_PASSES`.

---

## Changelog

- **1.25.0 (2026-12-15)** — Independent app visibility for current and past speakers, sponsors and investors (§6). Request and response formats are unchanged.
- **1.24.0 (2026-12-15):** Founders' 10 questions: participation `questions`, `PUT /events/{slug}/answers`, error `QUESTIONS_REQUIRED`. Additive.
- **1.23.0 (2026-12-14):** Emergency contacts (app team's request): new app-only table; public `GET /emergency-contacts` (§6.7); `GET/POST /app-admin/emergency-contacts`, `PATCH/DELETE /app-admin/emergency-contacts/{id}` (App data permission, §7A); website Admin → App data → Emergency contacts. Additive.
- **1.22.0 (2026-12-14):** `GET /contact` (§17.1): `people[]` adds `level` (`HEAD` / `MANAGER`; managers get smaller cards under the heads of their category). Additive.
- **1.21.0 (2026-12-14):** Giving passes at the scanner (§18.8): `GET /scanner/access` adds `canIssuePasses`; new `GET /scanner/passes`, `GET /scanner/passes/person`, `POST /scanner/passes/quote`, `POST /scanner/passes/give`, `POST /scanner/passes/take-back`. Event passes: scan and search reasons `NO_EVENT_PASS`, `EVENT_PASS_ONLY` (§18.3–18.4). `GET /users/me/passes` lists passes given by hand (team passes on every member's account); an event pass without days of its own has its event's date(s) as `validDays` (§12.6). New error codes `CANNOT_ISSUE_PASSES`, `PASS_SOLD_OUT`, `ALREADY_HAS_PASS`, `PROMO_INVALID`, `ALREADY_TAKEN_BACK`. Additive.
- **1.20.0 (2026-12-13):** Registration on another page (organisers' choice per event, e.g. the Campus Ambassador programme): event objects add `registersElsewhere` (§3.1); `participation.event` adds `registersElsewhere` and `registrationUrl` (the link, only for signed-in, onboarded, eligible users while registration is open; else `null`). For such events `POST /events/{slug}/register` and the team endpoints answer `409 REGISTERS_ELSEWHERE`. Additive.
- **1.19.0 (2026-12-13):** Entry QR and scanner (§18). `GET /users/me/entry-qr`: the account's entry QR (`text`, `png`, `svg`), made by the website on first request. Scanner (organisers and volunteers only): `GET /scanner/access` (`canScan`, `modes`), `POST /scanner/scan` (gate: pass valid today, one scan per pass; events: registered and qualified; refusals come as `result: "DENIED"` with a `reason`), `GET /scanner/people` + `POST /scanner/mark` (by hand, with a reason), `POST /scanner/undo`, `GET /scanner/entries`. New error codes `NOT_SCANNER`, `ALREADY_ENTERED`. `GET /users/me/passes`: the pass QR is no longer scanned and `checkIns` stays empty (§12.6). Additive.
- **1.18.0 (2026-12-12):** Event order: `GET /events` (§3) and `GET /schools` `events` (§5.1) return events in the order organisers set in the admin panel (events not placed follow by date). Show them in the order returned; don't re-sort by date. Paging (`page`, `limit`) follows the same order. No field added or removed.
- **1.17.0 (2026-12-12):** `GET /contact` (§17.1): `people[]` adds `category` (heading to group under, or `null`). Additive.
- **1.16.0 (2026-12-12):** `GET /investors` (§6.6): investors as people (name, designation, firm, bio, photo, LinkedIn, `track`, `isPast`), this year's and past, each group switched on/off by the organisers. `GET /sponsors` (§6.2): new field `isPast` (past sponsors, shown under "Past partners"); this year's and past sponsors are also switched on/off by the organisers, so the list can be empty. No field removed.
- **1.15.0 (2026-12-11):** Round dates only for the user's current round (organisers' decision): `participation.event.rounds[]` has dates for round 1 only; `track.rounds[]` in state `LOCKED` have `opensAt` / `closesAt` `null` again (reverses that part of 1.13.0). Rounds already passed (`SHORTLISTED`, followed by another round) shouldn't be shown. No field added or removed.
- **1.14.0 (2026-12-11):** `GET /locations` (§6.5): campus places for the Map tab (name, category, coordinates, optional description and photo). App-only data (§7A, `app-data-guide.md`): `GET /app-admin/access`, `GET`/`POST /app-admin/locations`, `PATCH`/`DELETE /app-admin/locations/{id}` for the app team's panel, with the App data permission (given by global admins; needed even by full website admins). Additive.
- **1.13.0 (2026-12-11):** `participation.event.rounds[]` adds `opensAt` and `closesAt` (the dates a new entry would get). `track.rounds[]` in state `LOCKED` now carry their `opensAt` / `closesAt`. Phases must no longer be shown to users: show only round dates and deadlines. The `PHASE_ASSIGNED` notification no longer names the phase. Additive.
- **1.12.0 (2026-12-07):** Speakers (§6.1) have `isPast`; this year's and past speakers each appear only while switched on in the admin panel. `GET /contact` (§17.1) adds `people` (the contact-page team; empty details are `null`). Additive.
- **1.11.0 (2026-12-06):** Contact form (§17): `GET /contact` (topics) and `POST /contact` (token optional). Influencer Summit (§16): an event with the new `feature` value `INFLUENCER_SUMMIT`; registering for it (`POST /events/{slug}/register` with `influencer`) is the creator application, and cancelling a pending one withdraws it. `participation` adds `influencerSummit`. Voting: `GET /influencers/categories`, `GET /influencers/categories/{slug}`, `POST /influencers/votes`, `DELETE /influencers/votes/{categorySlug}`; creator status: `GET /users/me/influencer`. New error codes `VOTING_CLOSED`, `INFLUENCER_CANNOT_VOTE`, `INFLUENCER_DETAILS_REQUIRED`, `INFLUENCER_LOCKED`; `ALREADY_APPLIED` also applies to creator applications. The account-deletion preview (§4.4) adds `isInfluencer` and `influencerVotes`. Additive.
- **1.10.0 (2026-12-05):** `POST /auth/apple` (Sign in with Apple for the app on iPhone and Android; not on the website). `GET` / `POST /users/me/delete` (account deletion: teams left or handed over automatically; login kept when the E-Cell site uses it; refused for organisers and pass holders). `GET /users/me` adds `hasApple`. New error code `ACCOUNT_LOCKED`. Additive.
- **1.9.0 (2026-12-04):** Email + password accounts in the app, with the website's rules and emails: `POST /auth/register`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` and `POST /users/me/password` (set or change; other sessions signed out). `GET /users/me` adds `hasPassword` and `hasGoogle`. Event objects add `cardImageUrl` and `feature`; `GET /events/{slug}` adds `documents`. The description formatting is documented (§3.1). The email-code sign-in stays but isn't shown in the app. New error codes `INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `EMAIL_IN_USE`, `LINK_INVALID`, `WRONG_PASSWORD`. Additive: nothing existing changed.
- **1.8.0 (2026-12-04):** Production is live. The planned endpoints are live: `GET /startups`, `GET /team`, `GET /passes`, `GET /users/me/passes`, `GET /users/me/accommodation` (§12). New: notifications (`GET /users/me/notifications`, `POST /users/me/notifications/read`, §13) and Campus Ambassadors (`GET`/`POST /users/me/ambassador`, `POST /users/me/ambassador/details`, `GET /ambassadors/leaderboard`, §14). New error codes `NOT_AMBASSADOR`, `ALREADY_APPLIED`, `APPLICATIONS_CLOSED`. **Changed from the planned shapes (never live before):** pass objects use `kind`, `pricing`, `validDays`, `features`, `eligibleProfessions`, `requiresPassTypeIds`, `maxPerUser`, `track` instead of `category`; the catalog adds `checkoutEnabled`; my-passes adds `hasActivePass` and `buyUrl`, and `upgradedTo` is `{ id, passCode }`. The admin endpoint (§7) is not used by the app. §15 maps screens to endpoints. Nothing existing changed.
- **1.7.0 (2026-11-19):** Campus Ambassador referral codes. `POST /users/me/onboarding` takes an optional `referralCode` (§4.3); `GET /users/me` and the onboarding profile return `referralCode` (`null` when none). Additive: nothing existing changed.
- **1.6.0 (2026-11-16):** Status: the testing base URL is live (since 2026-11-07). Summit dates are 15–17 January 2027; §12.5–12.7 examples and the pass-product list updated to the organisers' plan (no day passes); no shape changed. Founders' 10 startup details. `participation.event.asksStartupDetails` and `participation.startup` added; `POST /events/{slug}/register` and `POST /events/{slug}/teams` take an optional `startup` object (required for Founders' 10); new error codes `STARTUP_DETAILS_REQUIRED` and `STARTUP_ALREADY_REGISTERED`. Additive: nothing existing changed.
- **1.5.0 (2026-11-15):** Rounds and phases. `participation.event.rounds`, `participation.track` and `participation.teamsLocked` added; `submission.linkUrl` added; new `POST /events/{slug}/submission/link`. **Breaking:** `participation.finalist` and `participation.eventPass` removed (the per-event finalist pass was dropped before any app release used it).
- **1.4.5 (2026-11-13):** `participation` gained `finalist` (boolean) and `eventPass` (`{ priceInPaise }` or `null`, finalists only). Additive.

- **1.4.4 (2026-11-13):** Solo registrations can upload a submission on events with `requiresSubmission: true` (same `submission/init` + `complete` calls; versions per person). `participation` gained `submission`. New errors: `NOT_REGISTERED` (upload without registering; replaces `NOT_IN_TEAM` there) and `ALREADY_SUBMITTED` (cancelling a solo registration that has an upload). Additive otherwise.

- **1.4.3 (2026-11-11):** Organisers can hide or delete events. Hidden events are left out of `GET /events` and `GET /schools`, and every `/events/{slug}…` endpoint answers `NOT_FOUND` for them, as for a deleted event. No shape changes.

- **1.4.2 (2026-11-11):** `participation` (`GET /schools`, `GET /events/{slug}/participation`) gained `registered` (boolean), so solo registrations show without a second call. Additive.

- **1.4.1 (2026-11-11):** Event objects and the participation `event` gained `requiresSubmission` (boolean). Show the upload section only when it is `true`; uploads to other events return `SUBMISSION_CLOSED`. Existing events default to `false` unless organisers tick it. Additive field; the upload rule is new.

- **1.4.0 (2026-11-10):** Main site vs School Track. Event, speaker, sponsor, gallery and testimonial objects gained `track` (`MAIN` | `SCHOOLS` | `BOTH`), and their list endpoints accept an optional `track=main|schools` filter (§6.0). Without the filter, responses list the same items as before. School Track membership (§5, `GET /schools`) now follows `track` instead of the slug prefix; existing School Track events were set to `SCHOOLS`, so nothing changes for them. Additive.

- **1.3.3 (2026-11-08):** `GET /schools` gained `events`: every Schools Track event with the caller's participation in each (the track can now have several events). `event`/`participation` are unchanged and still describe the main event. Additive.

- **1.3.2 (2026-11-08):** Event objects gained `dateTba` (boolean). When `true`, show "Coming soon" and ignore `date`/`endsAt`. Additive; nothing else changed.

- **1.3.1 (2026-11-06):**
  - Event objects gained `endsAt` (end time, nullable) so the app can show a schedule from `GET /events`.
  - Enforces `eligibleProfessions` on individual registration, team create, and team join (`NOT_ELIGIBLE`).
  - Exposes `eligible` on `/events/{slug}/participation` and `eligibleProfessions` on `/events/{slug}`.
  - Implements `DELETE /events/{slug}/register` (cancels individual registration).

- **1.3.0 (2026-11-05):** Final plan. Added the planned endpoints with final shapes (§12): eligibility, cancel registration, startups, organising team, pass catalog, my passes, my hostel bed. Clarified `Retry-After` (sign-in endpoints only). No change to existing endpoints.

- **1.2.0 (2026-10-31):** Added site content endpoints: speakers, sponsors, gallery and testimonials (§6). Base URLs are now `esummit.ecellmnit.org.in` (production) and `dev.esummit.ecellmnit.org.in` (testing). The admin endpoint moved to §7 (unchanged).
- **1.1.0 (2026-10-30):** Implemented. Added onboarding (§4.2–4.3), the Schools Track and team endpoints (§5), and new error codes. Event objects gained `registrationOpen`, `registrationMode`, `minTeamSize`, `maxTeamSize`, `submissionDeadline`. The admin endpoint now uses E-Summit admin access and includes `team`. Base URL changed to `esummit.mnit.org.in`.
- **1.0.0-proposed (2026-10-24):** Initial proposed contract.


## Profile photos (API 1.26.0, pending deployment)

The onboarding profile response also includes `profilePhotoUrl` (`string` or `null`). On the website, the photo appears beside the name on the summit pass card, while upload and removal controls are in Edit My Details.

PUT /api/v1/users/me/photo accepts the user's Bearer token and raw JPEG bytes with Content-Type image/jpeg, at most 1 MiB. Crop on the device first, preferably to 512 by 512 pixels. Decoded images are limited to 16777216 pixels. The server validates, strips metadata and stores a 512 by 512 JPEG. The usual success envelope contains data.profilePhotoUrl (string).

DELETE /api/v1/users/me/photo removes the photo and returns data.profilePhotoUrl = null. Both operations allow 20 changes per hour per user. Errors include 400 (invalid image/type), 401 (authentication required), 413 (body too large), 429 (rate limit), and 503 (storage unavailable). Keep the previous image until saving succeeds. GET /api/v1/users/me returns the current URL. Session photo claims can be older, so use the profile response after editing.

The website accepts JPG, PNG and WebP source files up to 5 MB and crops them before encoding JPEG. Mobile should offer a picker, crop/zoom preview, Save, Cancel and Remove. Show initials when the URL is null. This photo belongs to the shared E-Cell/E-Summit account.


See [app-update-1.27.md](./app-update-1.27.md) for the consolidated app handover covering event categories, Panelists/Speaker tags, profile photo editing and Founders' 10 questions. The mobile question flow keeps drafts locally on Next and submits all required answers together on the final step.
