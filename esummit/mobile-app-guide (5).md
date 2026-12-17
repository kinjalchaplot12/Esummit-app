# E-Summit ’27 app: what to build (screens, flows and rules)

**For:** the app developer, and any AI coding assistant helping her.
**Version:** 1.23.0 (December 14, 2026), matching [`mobile-api-v1.md`](./mobile-api-v1.md) 1.23.0 and [`openapi-v1.yaml`](./openapi-v1.yaml).
**How to use the three files:** this guide says **what** each screen shows and does, and why. `mobile-api-v1.md` says **how** to call each endpoint (fields, errors, limits). `openapi-v1.yaml` is the same contract in machine-readable form, for generating types. When this guide names an endpoint, look it up there for the exact shapes (§ numbers refer to `mobile-api-v1.md`).

The app is a **second front door to the same E-Summit**, not a separate product. It talks to the same server and database as the website (https://esummit.ecellmnit.org.in). Everything a participant can do on the website, they can do in the app, except buying passes and admin work.

Approved Campus Ambassador accounts used only to track registrations may be excluded from the leaderboard by organisers. Their codes and personal counts continue to work. Show no rank when the CA dashboard returns `rank: null`, and show only the rows returned by `GET /ambassadors/leaderboard`.

---

## 0. Rules for AI coding assistants (read first)

If you are an AI helping to build this app, follow these rules. If a request conflicts with them, stop and tell the developer.

1. **The server decides; the app shows.** Never re-implement a rule the server already applies (eligibility, deadlines, team sizes, who can submit, results). Use the flags the API returns (`registrationOpen`, `eligible`, `canSubmit`, `teamsLocked`, `available`, `checkoutEnabled`…) to decide what to show, and show the server's `error.message` when an action fails.
2. **Use only the endpoints in `mobile-api-v1.md`.** Base URL `https://esummit.ecellmnit.org.in/api/v1` (live) or `https://dev.esummit.ecellmnit.org.in/api/v1` (testing). Don't call the website's own `/api/...` routes (without `/v1`), don't scrape web pages, and don't invent endpoints. If something seems missing, ask the organisers.
3. **Never hard-code content.** Event names, dates, descriptions, slugs, prices, speakers, rewards and wording all come from the API. The only fixed things are the base URL, the Google client IDs and the legal page links (§11).
4. **No passes are sold in the app.** No in-app purchase, no payment SDK, no card forms. "Buy" always opens the website (§7).
5. **No admin screens for organisers' data.** Organisers use the website. Don't build anything from §7 of the API guide. **Two exceptions:** a small panel for the **app-only tables** (today: campus locations), for accounts with the App data permission (since 1.14.0; follow [`app-data-guide.md`](./app-data-guide.md) exactly; never connect to the database), and the **Scanner** screen for organisers and volunteers (since 1.19.0, §9C).
6. **Branch on `error.code`, never on HTTP status or message text.** Show `error.message` to the user as it is: it is written for them.
7. **Tokens:** follow §2.1 of the API guide exactly: secure storage, single-use refresh tokens, one refresh at a time.
8. **Dates:** the API sends UTC ISO strings. Show them in India time (Asia/Kolkata). Summit days are plain dates (`2027-01-15`) and must not be time-zone shifted.
9. **Prices** are in paise: rupees = `priceInPaise / 100`.
10. **Don't store personal data you don't need**, never log tokens, upload URLs or passwords, and never send analytics with personal data.
11. **The testing server uses the real database.** Test only with clearly marked test accounts and clean up after.
12. **Don't build these:** email-code sign-in screens (§2.4 of the API guide; the website doesn't have it), push notifications (not in v1), in-app payments, admin screens for organisers' data (the app-only data panel in `app-data-guide.md` and the Scanner, §9C, are the exceptions).
13. **Must build (store rules):** Sign in with Apple on iPhone **and** Android (§3.9), and Delete account (§4.1). Apps without them are rejected.
14. **The app never makes a QR code.** The entry QR comes from the website (`GET /users/me/entry-qr`); show it as it is.

---

## 1. Words used everywhere

| Word | Meaning |
| :--- | :--- |
| **E-Summit ’27** | E-Cell MNIT Jaipur's entrepreneurship summit, **15–17 January 2027**, on campus at MNIT Jaipur. |
| **Main site / School Track** | Two parts of the same summit. The main site is for college students, professionals and founders; the **School Track** is for school students. Content has a `track`: `MAIN`, `SCHOOLS` or `BOTH` (§6.0 of the API guide). |
| **Profession** | What the user is: `COLLEGE_STUDENT`, `SCHOOL_STUDENT`, `PROFESSIONAL`, `ENTREPRENEUR`, `OTHER`. Chosen at onboarding. It decides which events they may join (`eligibleProfessions`) and whether they see the School Track first. |
| **Onboarding** | The "complete your profile" form every new account fills once (name, phone, country, pincode, profession, institute, optional referral code). The same form is the **Edit profile** screen later. Nothing can be registered before it's done. |
| **Event** | A competition, talk or workshop. Has a `slug` (its id in URLs and endpoints). |
| **Registration mode** | `INDIVIDUAL_ONLY` (register alone), `TEAM_ONLY` (create or join a team) or `INDIVIDUAL_OR_TEAM` (either). |
| **Team** | A group for one event: one **leader** (who created it) and members who joined with the 6-character **join code**. Status `FORMING` (too few members), `READY` or `DISQUALIFIED`. |
| **Submission** | What an entry hands in: a **file** (PPT, PPTX or PDF, up to 25 MB) or a **link** (Google Drive video etc.). Each new one is a new version; organisers see the latest. |
| **Round** | A stage of a competition (e.g. "Idea deck" → "Prototype video" → "Finale on campus"). Each round may ask for a file, a link or nothing. |
| **Phase** | A batch of entries with its own round dates. An entry joins the phase that is open when they first take part, and stays in it. |
| **Result** | After a round, organisers publish who is **shortlisted** (goes to the next round) or **not shortlisted**. Reaching the on-campus round is **qualified**. |
| **Founders' 10** | A startup event (`feature: FOUNDERS10_STARTUP_DETAILS`) that needs the startup's company name, startup name and CIN when registering. |
| **Genisys** | A team competition (`feature: GENISYS_TEAM_PASS`) with online rounds; teams that reach the on-campus round get the per-team **Genisys team pass**. |
| **Pass** | The ticket to enter the summit. Bought on the website only (or given by the organisers). At the gate the **entry QR** is scanned and the server checks the pass. |
| **Entry QR** | One QR per account (since 1.19.0), made by the website. Scanned at the gate and at every event the person is in; each team member has their own. |
| **CA (Campus Ambassador)** | A student who promotes E-Summit with a personal **referral code**; top 5 win rewards. |
| **Referral code** | A CA's code (e.g. `RAHUL27`). A new user can enter one at sign-up or onboarding; it can't be changed later. |
| **Influencer Summit** | A normal E-Summit event (`feature: "INFLUENCER_SUMMIT"`) where **creators** (Instagram, YouTube and other platforms) take part and participants **vote** for them, one creator in each **category** (e.g. Tech, Fashion). **Registering for it is applying as a creator.** |
| **Creator** | Someone who applied to the Influencer Summit (the API calls them `influencer`). Organisers approve each one into one category. Creators can't vote. |
| **Voting link** | A creator's short share link, `https://esummit.ecellmnit.org.in/v/{slug}`, which opens their category with them highlighted. |

---

## 2. App structure

Recommended bottom tabs (names are suggestions; the content is required):

| Tab | Contents | Main endpoints |
| :--- | :--- | :--- |
| **Home** | Summit dates, highlights, upcoming events, speakers (and a sliding "Past speakers" row), investors (and a sliding "Past investors" row; since 1.16.0), sponsors (with a "Past partners" row; leave each block out while it has nothing), "Buy your pass" when the user has no pass | `GET /events`, `/speakers`, `/investors`, `/sponsors`, `/testimonials`, `/users/me/passes` |
| **Events** | Group events by `category` (Flagship events, Speaker Sessions, Fun events, Other events); within Speaker Sessions, use `speakerSessionType` for the Panelists or Speaker label; each event keeps its registration and results page | `GET /events`, `GET /events/{slug}`, `GET /events/{slug}/participation`, `GET /schools` |
| **My summit** | Pass card with my entry QR (tap it for the big QR, §7), my events, my teams, my pass, hostel bed, notifications; **Open scanner** for scanners | `GET /users/me/entry-qr`, `GET /events` (with token), `/users/me/passes`, `/users/me/accommodation`, `/users/me/notifications`, `GET /scanner/access` |
| **Profile** | Profile details, Edit profile, password, Campus Ambassador section, legal links, sign out | `GET /users/me`, `/users/me/onboarding`, `/users/me/password`, `/users/me/ambassador` |

Other screens: sign-in screens (§3), onboarding (§4), passes catalog (§7), speakers, investors, sponsors, gallery, startups, organising team, notifications list, CA leaderboard, Influencer Summit vote and creator screens (§9A).

**Main site or School Track:** school students (`profession: SCHOOL_STUDENT`) see School Track content first (`track=schools`, and `GET /schools` for School Track events); everyone else sees the main site (`track=main`). Offer a switch ("School Track" / "Main summit") so anyone can look at the other part. Signed-out visitors see the main site.

**Signed out:** Home, Events (read-only), speakers, investors, sponsors, gallery, startups, team and passes catalog work without an account. Any action (register, team, submit, my summit, profile) asks the user to sign in first, then returns them to where they were.

---

## 3. Accounts: sign up, verify, log in, reset (same as the website)

One account works in the app and on the website: same email, same password, same Google sign-in, same data.

### 3.1 Welcome screen
Two buttons: **Log in** and **Create account**, plus "Continue with Google", "Continue with Apple" (§3.9) and "Browse without an account".

### 3.2 Create account
Exactly the website's form:
1. **Continue with Google** (`POST /auth/google`, §2.3) and **Continue with Apple** (`POST /auth/apple`, §2.12) at the top. They create the account if it doesn't exist, or sign in if it does.
2. "OR WITH EMAIL", then the fields: **Full name**, **Email**, **Password**, **Confirm password**, **Referral code (optional)**.
3. Under the password, live checks: at least 8 characters · a lowercase letter · an uppercase letter · a number. Under confirm: "Passwords match".
4. "By signing up you agree to our privacy notice" (opens https://esummit.ecellmnit.org.in/privacy).
5. **Create account** → `POST /auth/register` (§2.7).
   - Success → **Check your email** screen (§3.3). No tokens yet.
   - `EMAIL_IN_USE` → show the message with buttons **Log in**, **Continue with Google**, **Forgot password**.
   - `VALIDATION_ERROR` → show the message under the field named in `details.issues[].path`.
6. Link "Already have an account? Log in".

If the app was opened from a CA share link (e.g. `https://esummit.ecellmnit.org.in/r/RAHUL27`, which redirects to `/auth/register?ref=RAHUL27`), pre-fill the referral code.

### 3.3 Check your email
"We sent a link to **aarav@example.com**. Open it to verify your account, then log in." Buttons: **Open email app**, **Resend the link** (`POST /auth/resend-verification`, §2.8; after sending show "Sent! Check your inbox (and spam)."), **Log in**. The link opens the website, which confirms "Email verified"; the user then comes back and logs in. The link is valid for 24 hours.

### 3.4 Log in
1. **Continue with Google** and **Continue with Apple**.
2. **Email** and **Password**, **Log in** → `POST /auth/login` (§2.9).
3. **Forgot password?** link (§3.5) and "New here? Create account".

Errors (by `error.code`):
- `INVALID_CREDENTIALS` → "Invalid email or password." People who signed up with Google have no password: suggest **Continue with Google** or **Forgot password** (which gives them one).
- `EMAIL_NOT_VERIFIED` → the message plus **Resend the link** (uses the email typed above).
- `RATE_LIMIT_EXCEEDED` → "Too many sign-in attempts. Please wait 15 minutes and try again."

After any successful sign-in (password or Google): save the tokens (§2.1), then if `user.onboardingCompleted` is `false` go to **onboarding** (§4), otherwise to where the user was heading (or Home). This is what the website's `/auth/continue` page does.

### 3.5 Forgot password
Field **Email**, button **Send reset link** → `POST /auth/forgot-password` (§2.10). Always show the same answer: "If an account with that email exists, a password reset link has been sent to your inbox." The link opens the website's reset page (valid 1 hour), where the user sets a new password (same rules as sign-up). Then they log in in the app. After a reset, **every device is signed out**, including this app: if the app gets `INVALID_TOKEN`, go to Log in.

Optional, only if the organisers set up universal links / app links: open `/auth/verify-email` and `/auth/reset-password` links inside the app and use `POST /auth/verify-email` / `POST /auth/reset-password`. Without that, the website pages do the job; don't build them in the app.

### 3.6 Password while signed in (Profile → Password)
`GET /users/me` returns `hasPassword`:
- `false` (Google account): **Set a password**: New password + Confirm. Explain: "Set a password to also log in with your email, in the app and on the website."
- `true`: **Change password**: Current password + New password + Confirm.

Send `POST /users/me/password` (§2.11). On success show the server's message. **This device stays signed in; other devices and the website are signed out.** `WRONG_PASSWORD` → "Your current password is incorrect." under the current-password field.

### 3.7 Sign out
`POST /auth/logout` with the refresh token (§2.6), then delete the stored tokens and cached personal data (passes cache, profile) and go to the welcome screen.

### 3.8 Staying signed in
Access tokens last 15 minutes; refresh tokens 30 days and are single-use. Follow §2.1 rules 1–6 exactly. On `INVALID_TOKEN` (revoked, e.g. after a password reset elsewhere) clear everything and show Log in.

### 3.9 Sign in with Apple (iPhone and Android, not the website)
- Same place and size as the Google button, using Apple's official button style (black or white "Sign in with Apple"); Apple reviews this.
- iPhone: native sheet. Android: Apple's page in a browser window, then back to the app. Details, the nonce and the libraries are in §2.12 of the API guide.
- Send the name Apple gives on the **first** sign-in; Apple never sends it again.
- If the user chooses "Hide my email", the account's email is an Apple relay address. Show it as it is; emails still arrive.
- The website has **no** Apple button. People who use only Apple sign in on the website with "Forgot password" (it emails their address, or relay address, a link to set a password).
- If the server answers `SERVICE_UNAVAILABLE`, Apple isn't switched on yet: hide the button.

---

## 4. Onboarding and Edit profile

**Onboarding** appears once, right after the first sign-in, and before any registration. Load the form with `GET /users/me/onboarding` (§4.2) and save with `POST /users/me/onboarding` (§4.3).

Fields, in order (same as the website):
1. **First name**, **Last name**
2. **Phone number** (digits, spaces, `+ - ( )`)
3. **Country**, **Pincode**
4. **I am a…** (profession, from `form.professions`; show each option's `label`)
5. **Institute / school / company name**: the label changes with the profession (`instituteLabel`)
6. **Referral code (optional)**: only if `profile.referralCode` is `null`; once set, show it locked
7. For **school students only**: the unticked checkbox with `form.guardianConsentText`; it must be ticked

On success go where the user was heading. On `VALIDATION_ERROR` show each message under its field (`details.issues[].path`).

**Edit profile** (Profile → Edit) is the same screen with the saved answers filled in, and the same save call. The email can't be changed. Show the current account photo (`profilePhotoUrl`), or initials when null. Users can choose, crop, upload and remove their photo in Edit profile using the photo endpoints below. Changing the profession can change which events the user may join (`eligible`), and which part of the app they see first.

**Profile screen shows:** name, email, phone, profession, institute, referral code used (if any), photo or initials, buttons Edit profile, Password (§3.6), Campus Ambassador section (§9), My pass (§7), notifications, legal links (§11), Sign out, **Delete account** (§4.1).

### 4.1 Delete account (required by both stores)
1. Profile → **Delete account** opens a screen that loads `GET /users/me/delete` (§4.4 of the API guide).
2. If `canDelete` is `false`: show each `blockers[].message` and no Delete button.
3. Otherwise list what will happen, from the preview: registrations removed; for each of `teams`: "you leave {team}", "{newLeader} becomes the leader of {team}" or "{team} is deleted"; uploads deleted; CA record deleted (`isAmbassador`); Influencer Summit creator profile deleted (`isInfluencer`) and `influencerVotes` votes deleted; signed out everywhere; and when `keepsLogin`: "Your login is kept for the E-Cell MNIT website."
4. Ask for the **password** (only when `needsPassword`), a box where the user types **DELETE**, and, when `hasApple`, a "Confirm with Apple" step that gets a fresh authorization code.
5. **Delete my account** → `POST /users/me/delete`. On success clear tokens and cached data, show the server's `message`, go to the welcome screen.
6. `WRONG_PASSWORD`: show under the password. `ACCOUNT_LOCKED`: show the message.

---

## 5. Events

### 5.1 Events list
`GET /events?track=main` (or `schools`), 20 per page, `page` for more. **Keep the order the API returns** (organisers arrange it; since 1.18.0); don't sort by date. Each card: `cardImageUrl` (or `bannerImageUrl`), title, date and time in India time (or "Coming soon" when `dateTba`), location, a "Registered" badge when `isRegistered`, and a "Registration open" / "Closed" tag from `registrationOpen`.
Filters: All · Registered (`isRegistered`) · Open for registration (`registrationOpen`). A **Schedule** view groups events by day of `date` (leave out `dateTba` events).

### 5.2 Event page
`GET /events/{slug}` for the details and `GET /events/{slug}/participation` for the user's state (send the token when signed in). Show:
- Banner (`bannerImageUrl`), title, date/time (or "Date to be announced"), location.
- **Register now** (as on the website since 13 December): a button right under the title, date and location, shown only while `registrationOpen` is `true`. Tapping it scrolls smoothly down to the action area (§5.3), because on a phone that's below a long description. Hide it when registration isn't open.
- **Description** rendered with its formatting (headings, bullets, bold, italic, links: §3.1 of the API guide). Never show raw `**` or `#`.
- **Documents** (rules, problem statements): a list of `documents`; tapping opens the file in the browser.
- **Rounds** overview when `participation.event.rounds` isn't empty (name, what it asks for, "On campus" for `isOnCampus`).
- Who can join: if `eligibleProfessions` isn't empty, "Only for school students" (etc.).
- Team size when teams are allowed (`minTeamSize`–`maxTeamSize`).
- **The action area**, chosen by the table in §5.3.

### 5.3 What the action area shows (check top to bottom, first match wins)

| Condition (from `participation`) | Show |
| :--- | :--- |
| The event is the Influencer Summit (`feature` is `INFLUENCER_SUMMIT`, and `participation.influencerSummit` isn't `null`) | **The Influencer Summit box** instead of everything below (§9A.3) |
| Signed out | "Log in to register" → Log in, then back here |
| `onboardingCompleted: false` | "Complete your profile to register" → onboarding |
| `eligible: false` | "This event is only for …" (no buttons) |
| `team` is set | **Team card** (§5.5) |
| `registered: true` and `team: null` | "You're registered" + **Cancel registration** (only while `registrationOpen`) + submissions/rounds (§5.6) |
| `registrationOpen: false` | "Registration is closed" |
| `event.registersElsewhere: true` (since API 1.20.0, e.g. Campus Ambassadors) | "Registration for this event happens on another page." + **Register ↗**, which opens `event.registrationUrl` in the browser. Nothing is recorded in the app. |
| mode `INDIVIDUAL_ONLY` | **Register** button (§5.4) |
| mode `TEAM_ONLY` | **Create a team** and **Join with a code** (§5.5) |
| mode `INDIVIDUAL_OR_TEAM` | all three: Register alone, Create a team, Join with a code |

After every action, reload `participation` (and the event list's `isRegistered`).

### 5.4 Register alone, and cancel
- **Register**: `POST /events/{slug}/register` (§3.4). For **Founders' 10** (`participation.event.asksStartupDetails: true`) first show a form: **Company name**, **Startup name**, **CIN** (21 characters, must be a private limited company), and the checkbox "My company is a Private Limited company and is not registered under Section 8". Send them as `startup`. Errors such as `EVENT_FULL`, `REGISTRATION_CLOSED`, `NOT_ELIGIBLE`, `STARTUP_ALREADY_REGISTERED` come with a ready message.
- **Cancel**: `DELETE /events/{slug}/register` (§12.2), with a confirmation dialog. Not possible once a submission was made (`ALREADY_SUBMITTED`) or through a team (`TEAM_LOCKED`: leave the team instead).
- The user gets a notification and an email after registering or cancelling (sent by the server).

### 5.5 Teams
- **Create a team**: team name (2–50 characters) → `POST /events/{slug}/teams`. For Founders' 10 the leader also gives the startup details (as in §5.4). The creator becomes the **leader**. Show the **join code** big, with Copy and Share ("Join my team Rocket for E-Summit ’27 Genisys with code K7M2QX").
- **Join with a code**: 6 characters, case doesn't matter → `POST /events/{slug}/teams/join`. Errors: `TEAM_NOT_FOUND`, `TEAM_FULL`, `ALREADY_REGISTERED`, `TEAM_LOCKED`, `NOT_ELIGIBLE`.
- **Team card**: team name, status (`FORMING` "Needs N more members" / `READY` / `DISQUALIFIED`), members (name, school/college, Leader badge), join code (to share, while not locked).
  - Leader: **Remove** next to each member (confirm first) → `POST …/teams/remove-member`.
  - Everyone: **Leave team** (confirm) → `POST …/teams/leave`. A leader with members must remove them first (`LEADER_HAS_MEMBERS`); a leader alone disbands the team.
  - Hide Remove / Leave / join code when `teamsLocked` is `true` (after submitting, after the deadline, or once round 1 closed).
- Only the **leader** submits for the team, and only when the team is `READY`.

### 5.6 Submissions and rounds (Genisys, Founders' 10, School Track and other competitions)

**Events without rounds** (`participation.event.rounds` is empty, `requiresSubmission: true`): one upload section with the deadline (`submissionDeadline`), the latest file (`submission` / `team.latestSubmission`: name, size, version, time) and **Upload** (leader or solo entrant, while `submissionOpen`). Uploading again replaces it (new version).

**Events with rounds** use `participation.track` (§5.1 of the API guide). Show one row per round, in order, **leaving out rounds already passed** (since 1.15.0: a `SHORTLISTED` round followed by another round; once in round 2, round 1 disappears):

| `state` | Show |
| :--- | :--- |
| `LOCKED` | Round name only, greyed, **no dates** (they arrive once the user qualifies) |
| `UPCOMING` | "Opens {opensAt}" (or "Dates to be announced") |
| `OPEN` | Instructions, deadline `closesAt`, and the submit button (file or link, from `submissionKind`) when `canSubmit` |
| `SUBMITTED` | "Submitted {time}" with the file name / link, **Replace** while `canSubmit` |
| `AWAITING_RESULT` | "Submitted {time}" with the file name / link, then "Submissions for this round are closed. Your result will be shared here." ("This round has ended." for a round without a submission). **No dates**: the deadline has passed (the website does the same since 14 Dec 2026) |
| `MISSED` | "Not submitted: the round closed" |
| `SHORTLISTED` | "Shortlisted for the next round" (with a success icon) |
| `NOT_SHORTLISTED` | "Not shortlisted this time. Thank you for taking part." |
| `QUALIFIED` | "You've reached the on-campus round" (+ for Genisys, the team pass in §7) |

- **Don't show the phase** ("Phase 1") anywhere (since 1.13.0, organisers' decision). Show each round's dates instead: "Opens …" while it hasn't opened, and "Deadline …" from `closesAt` ("Ends …" for rounds without a submission; the day from `opensAt` for the on-campus round). **Only the current round has dates** (since 1.15.0): locked rounds show their name only. Before registering, list every round's name from `event.rounds[]` with dates for **round 1 only** ("Dates to be announced" when round 1's are `null`), and a line such as "The next round's dates are shown to those who qualify."
- `instructions` are the organisers' text for the round (plain text with line breaks).
- **Results appear by themselves** once organisers publish them; there is no separate results endpoint. A notification (`RESULTS_UPDATED`) tells the user to look.
- Submit only when `canSubmit` is `true`. In a team, only the leader sees the button; members see "Your team leader submits".

**Uploading a file** (`submissionKind: FILE`, or events without rounds): pick a `.ppt`, `.pptx` or `.pdf` up to `maxUploadBytes` (25 MB) with the document picker, then the three steps in §5.3 of the API guide: `submission/init` → `PUT` the bytes to `uploadUrl` (no Authorization header) → `submission/complete`. Show a progress bar, and "Uploaded: version N" at the end. On failure start again from `init`.

**Submitting a link** (`submissionKind: LINK`): a field for a Google Drive / Docs link ("Share → Anyone with the link can view"), then `POST …/submission/link` (§5.4).

**Genisys flow, end to end:** register a team → online rounds (submit, wait, results) → if shortlisted each time, the final round is on campus → `QUALIFIED` → the team leader buys the **Genisys team pass** on the website; members add accommodation on the website if needed.

**School Track:** the same rules; `GET /schools` (§5.1 of the API guide) returns every School Track event with the user's participation in one call, so the School Track screen needs only that call.

---

## 6. Site content

| Screen | Endpoint | Notes |
| :--- | :--- | :--- |
| Speakers | `GET /speakers?track=` | Photo, name, designation, organisation, talk title, bio, LinkedIn. Speakers with `isPast: true` go under a **"Past speakers"** heading after this year's; on Home they are their own sliding row. Either group may be switched off by the organisers (then it isn't returned): with no speakers at all, hide the speakers block. |
| Investors | `GET /investors?track=` | Since 1.16.0. Like speakers: photo, name, designation, firm (`organization`), bio, LinkedIn. `isPast: true` goes under a **"Past investors"** heading after this year's; on Home its own sliding row. Either group may be switched off (then it isn't returned): with none at all, hide the block. |
| Sponsors | `GET /sponsors?track=` | Group by `tier`; logo opens `websiteUrl`. Since 1.16.0 sponsors with `isPast: true` go under a **"Past partners"** heading (no tiers) after this year's; either group may be switched off. |
| Gallery | `GET /gallery?track=&event=` | Paged photos and videos |
| Testimonials | `GET /testimonials?track=` | Quote, name, role |
| Startups | `GET /startups` | Hide the section when empty |
| Organising team | `GET /team` | Sections and members; no emails |
| Map tab | `GET /locations?category=` | One card per place: name, category label, photo if any. Tap → Google Maps at the pin (`https://www.google.com/maps/search/?api=1&query={latitude},{longitude}`); Directions → `https://www.google.com/maps/dir/?api=1&destination={latitude},{longitude}`. No in-app map or Maps key. Filter by category in the app or with `?category=`. The places are app-only data (`app-data-guide.md`): changed on the website or from the app team's panel; never hard-code them. Empty list → "Places coming soon". |
| Aftermovie | open `https://www.youtube.com/watch?v=Oat4Rorqk_c` | "Relive E-Summit ’26" |

Empty lists mean "not announced yet": hide the section or show "Coming soon"; never show placeholder people or logos.

---

## 7. Passes, QR code and hostel bed (shown in the app, bought on the website)

- **Passes catalog** (`GET /passes`, §12.5): cards with name, price (₹), what's included (`features`), days covered, and one button chosen by the order in §12.5: "You have this pass" / "On sale soon" (`checkoutEnabled: false`, which is the case **until payments open**) / **Buy on website** / "Sold out".
- **Buy on website** opens `buyUrl` in the in-app browser (`expo-web-browser`). The user logs in there with the **same email and password or Google**. When the browser closes, reload `GET /users/me/passes`.
- **"Buy your pass" button**: on Home and My summit whenever `GET /users/me/passes` says `hasActivePass: false`.
- **My entry QR** (`GET /users/me/entry-qr`, §18.1, since 1.19.0): the QR scanned at the gate and at events. Show it at the top of **My summit**, the user's **pass card** (name, school / college / work, "I am a", dates 15–17 Jan 2027, pass) with a **small copy of the entry QR in its corner** (about 64 × 64, on a white tile). **Tapping the small QR opens a pop-up** (or full-screen sheet) with the QR **big** (240 × 240 or more, white background, screen brightness up if you can), the note "Show this QR at the gate and at every event you're in. Everyone in a team is scanned with their own QR. Don't share it.", **Save QR** (optional: saves the PNG to the phone) and **Close**; tapping outside it or the back button also closes it. There's no separate QR card any more (same as the website since 13 December). Cache it so it works offline. Every account has one, with or without a pass.
- **My pass** (`GET /users/me/passes`, §12.6): the pass name, days and `passCode`. **Don't show `qrCodeData` as the QR to scan any more** (since 1.19.0 the gate scans the entry QR). Cache it. Since 1.21.0 passes the organisers gave by hand are listed too, and a team pass appears on every team member's account. On the pass card, the **Pass** line shows the name(s) of the active main pass(es) held (e.g. "E-Summit pass"), or "Not bought yet" when there is none (as on the website).
- **Genisys team pass**: a pass with `pricing: PER_TEAM` and `event.slug` of the Genisys event. Show it only to users whose Genisys `participation.track` has a `QUALIFIED` round; only the team **leader** buys it ("Your team leader buys this pass" for members). **One pass covers the whole team** (owner's rule, 14 Dec): every member gets it. It lets them in at the gate on Genisys's day(s) and into **Genisys only**, not other events; Genisys itself needs it at its entrance.
- **Hostel bed** (`GET /users/me/accommodation`, §12.7): block, location, check-in/out dates, room (or "to be assigned"). Hidden when `null`. Booked on the website.

---

## 8. Notifications

`GET /users/me/notifications` (§13): load on app start, when the app returns to the foreground, and on pull-to-refresh. Badge = `unreadCount`. Opening the list can mark everything read (`POST /users/me/notifications/read` with no body), or mark one when tapped (`{ "ids": [id] }`). Tapping opens the event screen for `/events/{slug}` or `/schools/events/{slug}` links, the CA section for `/ca…`, otherwise the `url` in the browser. No push notifications in v1.

---

## 9. Campus Ambassador section (Profile)

Everything is in §14 of the API guide. In short: `GET /users/me/ambassador` and show by `status`:
- `NONE`: "Become a Campus Ambassador" card (tagline, top-5 rewards, steps) with **Apply** when `applicationsOpen` → in-app form (`POST /users/me/ambassador`: college, year, city, phone, **Instagram (required)**, LinkedIn, why you want to join).
- `PENDING`: "Application under review".
- `APPROVED`: code and link (Copy, Share), WhatsApp message (Copy, Open WhatsApp), Instagram story steps, tasks, numbers, rank, top-5 status and rewards, milestone tiers (only if any), people referred, **Leaderboard** (`GET /ambassadors/leaderboard`).
- `REJECTED` / `REMOVED`: a short neutral line; no Apply.
- When `missing` contains `instagram`: a one-time "One detail missing" sheet on app start (with "Later"), saved with `POST /users/me/ambassador/details`.

---

## 9A. Influencer Summit: voting and creators

Everything is in §16 of the API guide. The server enforces every rule; the app only shows the state it returns.

**Show `program.rules` under "How voting works" (don't hard-code them).** The server's rules, for you: one vote in **each** category; the vote can be changed or taken back until voting closes; you need a verified email and a completed profile; creators can't vote (they get `me.blockMessage`); results stay hidden until the E-Summit team publishes them.

### 9A.1 Vote screen (`GET /influencers/categories`)
- Open it from the Home card (§9A.4), the Influencer Summit event page, a notification, or a voting link.
- Top: title, `program.tagline`, one plain line of text from `program.voting` (no badge, border or coloured dot): "Voting is open until {votingClosesAt}." / "Voting opens on {votingOpensAt}." / "Voting has closed.", and when signed in "You've voted in **`me.votedCount`** of **`me.categoryCount`** categories" with a progress bar.
- When `me.canVote` is `false`, one note with `me.blockMessage` and its action (log in / resend the verification email / complete your profile; for `INFLUENCER` and `VOTING_CLOSED` no action).
- One card per category: name, description, up to 4 faces (`preview`: photo, or initials when `photoUrl` is null), "{influencerCount} creators", and "Your vote: {myVote.displayName}" or "Not voted yet". Tapping opens §9A.2.
- After results are published (`program.resultsPublished`), each card shows its top 3 (`results`: rank, name, votes) instead.
- Below: "How voting works" (`program.rules`, numbered). A line "Are you a creator? Apply to take part" when `program.applicationsOpen`: it opens the Influencer Summit **event screen** (`program.event.slug`, §9A.3).

### 9A.2 Category screen (`GET /influencers/categories/{slug}`)
- Category pills at the top (`categories`, a tick when `voted`) to jump between categories.
- One card per creator, **in the order the server gives** (it's a fair, per-person order; don't sort): photo or initials, name, the main platform line (e.g. "YouTube · @riyatech · 120K subscribers", opening its `url`), small links for the other platforms, the bio, and:
  - this creator is `myVote`: a "YOUR VOTE" tag, "✓ Voted", and "Take back my vote" (`DELETE /influencers/votes/{slug}`);
  - another creator has the vote: "Vote instead" (`POST /influencers/votes`, which moves the vote);
  - no vote yet: "Vote";
  - `me.canVote` false: no button (the note at the top explains why); signed out: "Log in to vote" → sign in → back here;
  - a Share action (`shareUrl`).
- After a vote, update the screen and offer **Next: {next category without a vote}**.
- When opened from a voting link with a creator's `slug`, scroll to that creator and highlight them briefly.
- After results are published: show `rank` and `votes` on each card (the list comes ranked).

### 9A.3 The Influencer Summit event screen: apply as an influencer, and Vote
There is **no separate apply screen**. The Influencer Summit is listed with the other events; its event screen is the same as any event's (banner, description, documents), and only the **action area** changes. Load `GET /events/{slug}/participation` as for every event; on this event `participation.influencerSummit` is filled (API guide §16.6).

**Top part (apply / status), by `influencerSummit.status`:**
- Signed out: **Log in to apply** and **Create account**. Profile not completed: **Complete your profile**.
- `NONE` and `participation.event.registrationOpen`: an **APPLY AS AN INFLUENCER** button. It opens the **apply form as a sheet / modal** over the event screen (bottom sheet on phones). Show **one step at a time** with a step indicator (1 Your details · 2 Your platforms · 3 Your category), **NEXT** (checks that step's fields first) and **BACK** (keeps what was typed):
  1. **Your details:** **Name you create under** (`displayName`, 2–80) and **About your content** (`bio`, 20–500, shown on their card).
  2. **Your platforms ("Where you create content"):** checkboxes: Instagram, YouTube, X (Twitter), LinkedIn, Facebook, Snapchat, Threads, Moj / Josh, Other (up to 5). For each ticked platform a block with **Account ID or link** (placeholder per platform, e.g. "@yourname" for Instagram, "@yourchannel or https://youtube.com/@…" for YouTube, "Profile link" for LinkedIn / Facebook / Moj / Josh), optional **Followers** ("Subscribers" for YouTube, e.g. "45K"), for Other also **Platform name**, and a **My main platform** radio (the first ticked one by default). At least one platform before NEXT.
  3. **Your category:** one card per category from `influencerSummit.categories` (name and description), pick one (`preferredCategoryId`, required): "Pick the category you want to be voted in. Once the E-Summit team approves your application, voters will find you there." Skip this step when `categories` is empty.
  4. On the last step the button reads **SEND APPLICATION**: → `POST /events/{slug}/register` with `{ "influencer": { … } }`, **main platform first** in `platforms`. Show `error.message` inside the sheet, on the step it belongs to (e.g. "Instagram: the link must be on instagram.com." → back to step 2). On `201` close the sheet and reload the participation.
  - No photo upload: the organisers add the photo; until then the card shows initials.
- `NONE` and registration closed: "Creator applications are closed."
- `PENDING`: "Application received. We'll email you once the team has reviewed it." Also say they can't vote while they take part. A **Withdraw application** button: confirm, then `DELETE /events/{slug}/register` (registration and application both go; they can apply again while registration is open).
- `APPROVED`: "You're in: {category}", **their voting link** (`influencer.shareUrl`) with Copy, **Share on WhatsApp** (`whatsapp://send?text=` + `shareMessage`) and copy-the-message, and a tip to post it as a story (link sticker with the voting link, `storyText` as the caption). No withdraw button (the server answers `INFLUENCER_LOCKED`).
- `REJECTED`: "Your application wasn't selected this time." (they can vote; no new application).
- `REMOVED`: "You're no longer part of the Influencer Summit vote."

**Bottom part (the Vote button), from `influencerSummit.vote`**, separated by a thin line:
- `state` `OPEN`: **VOTE NOW**, or **CONTINUE VOTING** once `votedCount > 0` with "You've voted in {votedCount} of {categoryCount} categories"; for a creator taking part (`PENDING` / `APPROVED`), **SEE THE VOTE**. It opens the Vote screen (§9A.1).
- `state` `SOON`: "Voting opens on {opensAt}" (no button).
- `resultsPublished`: **SEE THE RESULTS** → Vote screen.
- Otherwise: nothing.

**"I'm a creator" from Profile:** `GET /users/me/influencer` gives the same status (and `event`) anywhere else in the app; use it for the Profile row and send people to the event screen (`event.slug`) to apply or withdraw.

### 9A.4 Where the vote appears
- **Home:** while `program.voting` is `OPEN` and there is at least one category, a card "Vote for your favourite creators": up to 8 faces from the categories' `preview`, "{N} categories. Pick one creator in each…", **Vote now** → §9A.1. Hidden otherwise (that's how the website works too).
- **The Influencer Summit event screen:** apply / status and the Vote button (§9A.3).
- **Profile:** an "Influencer Summit" row when they applied (status not `NONE`), opening the Influencer Summit event screen.
- **Notifications** about applications and approval link to the Influencer Summit event page (`/events/{slug}`: open that event screen); "not selected" links to `/vote` (open §9A.1).

## 9B. Contact us (Profile → Contact us, and on the sign-in screen)
- A form: **Your name**, **Email** (read-only when signed in: "Your account's email. We'll reply here."), **Phone** (optional), **What is it about?** (picker from `GET /contact`, §17.1 of the API doc), **Your message** (10–3000 characters, with a counter), and **Send message**.
- Signed in: pre-fill name and phone from `GET /users/me`, send the Bearer token. Signed out: no token.
- On `201`: replace the form with "Message sent. We've emailed a confirmation to {replyTo}, and the E-Summit ’27 team will reply to that address." and a **Send another message** button.
- Show errors above the form. Below it: "We use these details only to reply to you." with a link to the Privacy notice.
- **Our team** (since 1.12.0): `GET /contact` also gives `people`. Show a card per person: photo (or the first letter of the name), name, role, and **only the details that aren't null**: email (opens the mail app), phone (**Call** and **WhatsApp**, `https://wa.me/<digits>`, add 91 to a 10-digit number), LinkedIn. With no people, leave this part out. Since 1.17.0 each person may have a `category` (e.g. Sponsorship, Technical): show the people grouped under category headings, in the order each category first appears; people without one go under "Our team". Since 1.22.0 each person has a `level`: in each category show the **heads** (`HEAD`) as full-size cards, then **all its managers** (`MANAGER`) in a row of **smaller cards** (same design, about 2/3 the size) just below; on a phone one per line, a bit narrower than a head's card.

## 9C. Scanner (organisers and volunteers only; since 1.19.0)

The same scanner as the website's `/scan`, with everything it has. Rules and shapes: §18 of the API guide.

- **Who sees it:** call `GET /scanner/access` after sign-in and when My summit opens. Show an **Open scanner** button (My summit or Profile) only when `canScan` is `true`. Everyone else never sees it.
- **Top:** "Scanning for" dropdown from `modes` ("Gate entry", "Event: …"), remembered on the device; under it the count ("412 entered today" / "37 of 52 registered are in", from `GET /scanner/entries`).
- **Camera** (`expo-camera`, back camera, QR only) in a square with a frame and "Point the camera at the QR". Send what it reads to `POST /scanner/scan`. **Check a QR once while it stays in view**; the same QR again only after it has been out of view for about 3 seconds; one request at a time; no scanning while a reason box is open.
- **Result card:** big **green "ALLOWED"** or **red "NOT ALLOWED"**, the server's `message`, photo (or first letter), name, college and masked email (to compare with their ID), the pass name and days (gate) or "Team X: 2 of 4 in" (events). Sound or vibration: one buzz allowed, two denied. An **Undo this entry** link when there is an `entry`: asks for a reason (3–300 characters), then `POST /scanner/undo`.
- **"Can't scan? Find the person":** search box (`GET /scanner/people`, 2+ letters; a full email finds anyone), each result with its status and a **Mark present** button that asks for a reason (`POST /scanner/mark`). Explain: "Marking by hand skips the checks (pass, registration). Give a reason; it's saved with your name."
- **Recent:** the last 10 entries (`GET /scanner/entries?…&limit=10`), each with Undo; marked-by-hand ones show "by hand". Refresh after every scan, mark and undo.
- Camera permission refused: explain how to allow it; the search still works. Network errors: "No connection, try again" (no offline scanning).
- `NOT_SCANNER` on any call: access was removed; close the screen and hide the button.
- **Give a pass (since 1.21.0; only when `canIssuePasses`):** for someone who paid at the desk or gets a free pass (API §18.8). A **Give a pass** button on red results `NO_PASS`, `PASS_NOT_TODAY`, `NO_EVENT_PASS`, `EVENT_PASS_ONLY`, and on search results ("Give a pass" for those statuses, "Passes" for the others). It opens a sheet (camera paused) with: the person's current passes (`GET /scanner/passes/person`), each with **Take back** when `canTakeBack` (asks for a reason; "A team pass is taken back from the whole team. Money paid outside isn't refunded here."); a **Pass** dropdown from `GET /scanner/passes` ("E-Summit pass · ₹499 · 412 left", "not on sale", sold out disabled; pre-select this event's own pass, or at the gate the first on-sale pass with no event); **Promo or Campus Ambassador code** with Apply / Remove; the price line from `POST /scanner/passes/quote` (for a team pass: "Team pass for Team Nova: all 3 members get it (names)"); **Amount they paid (₹, 0 if free)**, pre-filled with the quote's `amount`; **Payment reference** (optional); **Reason** (required); **Give pass** / **Give to the team**. A code error shows under the code box. After giving: close the sheet, show "Given: … (ES27-…)", and **if it was opened from a scan, scan that QR again at once** (they turn green); from search, reload the search.

---

## 9D. Emergency contacts (Profile → Emergency contacts; since 1.23.0)

- `GET /emergency-contacts` (API §6.7), no sign-in needed. One row per contact: **name**, the **position** under it when it isn't `null`, and a **call button** on the right that opens the dialer (`tel:` + `phone` without spaces, `-` or brackets).
- In the order received. With none: "Contacts coming soon". Cache the list so it works offline; refresh when the screen opens.

## 10. Errors, loading and offline

- Every screen has three states: **loading** (skeleton), **error** (the server's `error.message` or "Couldn't load. Check your connection." + Retry), **empty** (a friendly line, e.g. "No events yet").
- Buttons that call the server show a spinner and are disabled until the answer arrives (no double taps).
- `RATE_LIMIT_EXCEEDED`: show the message; if `Retry-After` is present, disable the button for that many seconds.
- `ONBOARDING_REQUIRED`: open onboarding, then come back.
- `TOKEN_EXPIRED`: refresh once and retry silently. `INVALID_TOKEN` / `UNAUTHORIZED`: sign in again.
- Offline: show cached lists read-only and the cached pass QR; actions need a connection.
- Emails the server sends (the app doesn't send any): verification, password reset, password changed, registered/cancelled, team updates, submissions, results, CA updates, Influencer Summit application and approval. They come from **E-Summit MNIT Jaipur**. Tell users to check spam.

---

## 11. Fixed links

| What | URL |
| :--- | :--- |
| Terms and conditions | https://esummit.ecellmnit.org.in/terms |
| Privacy notice | https://esummit.ecellmnit.org.in/privacy |
| Contact (the app has its own Contact us screen, §9B) | https://esummit.ecellmnit.org.in/contact |
| Website | https://esummit.ecellmnit.org.in |
| Instagram | https://www.instagram.com/e_cell_mnit |

There is no refund policy page at the moment; don't link one.

---

## 12. Website page → app screen

| Website | App |
| :--- | :--- |
| `/` home | Home tab |
| `/auth/register`, `/auth/login`, `/auth/forgot-password` | §3 sign-in screens |
| `/auth/verify-email`, `/auth/reset-password` | stay on the website (links in emails) |
| `/onboarding` | Onboarding / Edit profile (§4) |
| `/events`, `/events/{slug}` | Events tab, event page (§5) |
| `/schools`, `/schools/events/{slug}` | School Track screens (§5.6, `GET /schools`) |
| `/speakers`, `/investors`, `/sponsors` | Content screens (§6) |
| `/passes`, `/schools/passes` | Passes catalog (§7; buying opens these pages) |
| `/dashboard` (My summit) | My summit tab: pass card with the entry QR (tap for the big QR), my events, teams, pass, bed, notifications |
| `/ca`, `/ca/apply`, `/ca/dashboard`, `/ca/leaderboard` | Campus Ambassador section (§9) |
| `/vote`, `/vote/{category}` | Vote screen, category screen (§9A.1–9A.2) |
| `/v/{slug}` (creator's voting link) | category screen with that creator highlighted (§9A.2), or leave it to the browser |
| `/contact` | Contact us screen (§9B) |
| `/terms`, `/privacy` | open in the browser (§11) |
| `/account/delete` | Profile → Delete account (§4.1); give this URL in Google Play's Data safety form |
| `/scan` (scanner) | Scanner screen (§9C), only for scanners |
| `/admin` | **not in the app** |

---

## 13. Testing checklist (before each release)

1. Sign up with email → verification email → verify on the website → log in in the app → onboarding.
2. Log in with Google (new and existing account); set a password; log in on the website with it.
3. Wrong password, unverified email (resend works), forgot password → reset on the website → old app session asks to log in.
4. Edit profile, change profession, see eligibility change.
5. Register for an individual event, cancel; create a team, join it from a second test account, remove, leave.
6. Founders' 10 registration with startup details (invalid CIN is refused).
7. Upload a PPT/PDF (and a link round); replace it; see the new version.
8. Rounds: states before and after results are published (ask an organiser to publish on the testing server).
9. Passes catalog buttons; "Buy on website" opens the right page; My pass QR offline.
10. Notifications badge and tapping; CA apply, missing Instagram prompt, approved CA dashboard and leaderboard.
11. Token refresh after 15 minutes; sign out clears everything.
12. Small phone (360 px wide) and large phone; Android back button; dark mode if supported.
13. Sign in with Apple on iPhone and Android (new account, same Apple ID on the other phone, "Hide my email").
14. Delete account: as a team leader (team handed over), as a member, alone in a team, and as an Apple user; the app returns to the welcome screen.
15. Influencer Summit (ask an organiser to switch voting on on the testing server): vote in two categories, change one vote, take one back; signed out, unverified and not-onboarded accounts see the right note; apply as an influencer from the event screen with a second account (pending: can't vote; withdraw and apply again), get approved (no withdraw any more), copy and open the voting link; results hidden until published, then shown ranked.
16. Entry QR and scanner (ask an organiser to give a test account Scanner access on the testing server): the small QR on the pass card opens the big QR (also offline), Close / tap outside / back close it, and it matches the website's; the scanner button appears only for that account; gate: a test pass valid today (once the organisers can issue one) → green, the same QR again → red "already entered", an account with no pass → red; event: a registered test account → green, not registered → red; the same QR held in front of the camera gives one result, not several; mark present by hand and undo both ask for a reason; remove the account's Scanner access → the button disappears.
17. Event page: **Register now** shows under the title only while registration is open and scrolls down to the action area. The Campus Ambassador event (registers on another page, once the organisers add it): signed out → "Log in to register"; signed in with a profile → **Register ↗** opens the link in the browser; trying to register in the app is refused with `REGISTERS_ELSEWHERE`.
18. Give a pass (a Scanner access test account on the testing server, with a test pass that an organiser makes for you): scan an account with no pass → red → **Give a pass** → pick the pass, apply a wrong code (error shown) and a right one (price line updates), reason → green after the automatic re-scan; the pass shows on that account's My pass and pass card; take it back from the search → it disappears; a second volunteer can't take it back; Genisys (only with a test team): giving the team pass to one member gives it to all, and scanning a team without it at Genisys says "needs the Genisys team pass".
19. Contact us: in a category with heads and managers (ask an organiser to mark a test person as Manager on the testing server), the managers' smaller cards sit below the heads' cards; a category with only managers shows just their row.
20. Emergency contacts: signed out and signed in, the list shows in order; a contact without a position shows just the name; the call button opens the dialer with the right number; a contact hidden on the testing server disappears after reopening the screen.


## Profile photos (API 1.26.0, pending deployment)

PUT /api/v1/users/me/photo accepts the user's Bearer token and raw JPEG bytes with Content-Type image/jpeg, at most 1 MiB. Crop on the device first, preferably to 512 by 512 pixels. Decoded images are limited to 16777216 pixels. The server validates, strips metadata and stores a 512 by 512 JPEG. The usual success envelope contains data.profilePhotoUrl (string).

DELETE /api/v1/users/me/photo removes the photo and returns data.profilePhotoUrl = null. Both operations allow 20 changes per hour per user. Errors include 400 (invalid image/type), 401 (authentication required), 413 (body too large), 429 (rate limit), and 503 (storage unavailable). Keep the previous image until saving succeeds. GET /api/v1/users/me returns the current URL. Session photo claims can be older, so use the profile response after editing.

The website accepts JPG, PNG and WebP source files up to 5 MB and crops them before encoding JPEG. Mobile should offer a picker, crop/zoom preview, Save, Cancel and Remove. Show initials when the URL is null. This photo belongs to the shared E-Cell/E-Summit account.


See [app-update-1.27.md](./app-update-1.27.md) for the consolidated app handover covering event categories, Panelists/Speaker tags, profile photo editing and Founders' 10 questions. The mobile question flow keeps drafts locally on Next and submits all required answers together on the final step.
