# E-Summit '27 App: Current UI Design Brief

> **For the Claude reading this:** This file describes the current user interface of a mobile app, so you can suggest a better visual design without seeing the code. The person who sends it to you will usually attach phone screenshots as well. Treat the screenshots as the truth for how things look, and use this file for the exact colours, sizes and rules behind them. **What we'd like from you** is in the last section.

---

## 1. What the app is

- The **official mobile app for E-Summit '27**, the entrepreneurship summit run by **E-Cell, MNIT Jaipur** (a college in India). The summit is on **16–17 January 2027** on the MNIT Jaipur campus.
- The users are college and school students, startup founders, and some volunteers who scan passes at the gate.
- In the app, people can browse events and register for them, see speakers, investors and sponsors, find places on campus, and show their entry pass QR at the gate.
- It's built with **React Native (Expo SDK 57)**, runs on Android and iOS, and is **dark theme only**.
- All content comes live from the summit website's API (events, speakers, sponsors, passes, campus places), so designs must cope with missing photos, long names and empty lists.

### The problem we want to fix

A friend reviewed the app and felt that **some cards and elements look "AI-generated" or templated**, and that it could use **better shades of the same colour palette and better icons**. We want it to feel designed on purpose, with its own identity, while **keeping the brand colours and the logo**.

---

## 2. Brand assets (must keep)

- **Logo:** the official "E-Summit '27" wordmark, a wide horizontal logo (about 3.4 : 1) with a transparent background. It sits at the **top right** of every main screen, about 44 px tall.
- **Brand colours:** Rebecca Purple `#65279C`, Indigo Ink `#3D1269`, Lavender `#D8D2DC`, and a near-black background. New shades of these are welcome; a different brand colour is not.
- **Event posters** from the website are **1080 × 1350 (4:5)** and are shown whole, never cropped. They're colourful and busy, so the UI around them should be calm.

---

## 3. Design tokens in use today

All colours, sizes and fonts come from a small token system. No screen uses a hex value directly.

### 3.1 Colours

| Token | Hex | Used for |
|---|---|---|
| `background` | `#07040B` | Every screen's background (near-black with a purple tint) |
| `card` | `#150C20` | Every card, tab bar, chip, segmented control, sheet |
| `cardBorder` | `#2B1C3B` | 1 px border around every card |
| `surfaceAlt` | `#22152F` | Round icon buttons, boxes inside cards |
| `primary` (Rebecca Purple) | `#65279C` | Main buttons, active tab pill, selected chip, countdown card, icon circles |
| `secondary` (Indigo Ink) | `#3D1269` | Countdown number boxes, image placeholders, pass gradient end, avatar fill |
| `accent` (Lavender) | `#D8D2DC` | Badges/tags, avatars, "See all" links, the year "'27", check marks |
| `text` | `#FAFAFA` | Main text |
| `textMuted` | `#A89DB3` | Secondary text |
| `success` (mint) | `#7EE2A8` | "● LIVE", "Active" pass, valid scan |
| `danger` (rose) | `#FF9B9B` | Errors, log out |
| `warning` (amber) | `#FFC46B` | Already scanned |
| `accentTint` | Lavender at 12% | Circles behind icons (Profile menu, empty states) |
| `glassDark` | `#07040B` at 55% | Pills laid over images |

**Gradients:**
- **Pass card:** Rebecca Purple → Indigo Ink, diagonal from top-left to bottom-right.
- **Card scrim:** transparent to 92% black at the bottom of image cards. Mostly unused now.

### 3.2 Typography

- **Headings and numbers:** **Space Grotesk** (700 Bold, 600 SemiBold, 500 Medium)
- **Body text:** **Inter** (400, 500, 600, 700)
- **Sizes (px):** 11 · 12 · 13 · 15 · 16 · 18 · 20 · 24 · 28 · 32 · 40
  - Screen titles: 28 Bold
  - Section titles: 20 Bold
  - Home welcome title: 40 Bold
  - Body text: 15
  - Small print: 11–13
- **Kicker labels:** ALL CAPS, 12 px, letter-spacing 1.2 (for example "WELCOME TO" and "SUMMIT STARTS IN").

### 3.3 Spacing, corners and touch targets

- **Spacing:** a 4 px grid (4, 8, 12, 16, 20, 24, 32, 40, 48, 64). Screen side padding is **20 px**.
- **Corner radii:**
  - small 8, medium 12, input 14
  - **cards 20**, large cards 24, tab bar 24
  - **every button, chip and badge is a full pill**
- **Minimum touch target:** 44 px.
- **Tab bar:** floats 12 px from the sides and 20 px from the bottom, 68 px tall.

### 3.4 Icons

- **Lucide icons only** (`lucide-react-native`): outline style, stroke width 1.5–2.
- Icons used now:
  - Navigation and actions: House, CalendarDays, MapPin, Ticket, User, ArrowLeft, ChevronRight, Search, Bookmark, X
  - Feature icons: Clock, Navigation, QrCode, ScanLine, Mic, Handshake, BadgeIndianRupee, Rocket, Gift, Lock
  - Status icons: CircleCheck, CircleAlert, TriangleAlert, CloudOff, Mail, MailCheck, LogOut, HelpCircle, Linkedin, Eye/EyeOff, ImageIcon
- Icons usually sit in a **filled circle**: Rebecca Purple on Map cards, Lavender at 12% on Profile and empty states.

---

## 4. Shared components

| Component | How it looks today |
|---|---|
| **Card (generic)** | `#150C20` fill, 1 px `#2B1C3B` border, radius 20–24, padding 16–20. **Almost every surface in the app is this same card.** |
| **Button** | Always a pill. Primary = purple fill + white text. White = white fill + black text. Outline = 1 px border. Text = no background. Heights 44 / 50 / 56. |
| **Badge** | Small pill, 12 px semibold text. Lavender fill + black text (default), purple, mint, rose, or neutral (`#22152F` + muted text). |
| **Chip** (filters) | Pill, 38 px tall, card fill + border. When selected: purple fill (or white). |
| **SegmentedTabs** | Pill track (card fill + border) with equal segments; the active one is a purple pill. |
| **IconButton** | 44 px circle, `#22152F` fill, white icon (back, close, share). |
| **SectionTitle** | 20 px bold title on the left, Lavender "See all" text link on the right. |
| **Header** (main tabs) | Left: Lavender 44 px circle with black initials, "Hello" (12 px muted) and the first name (16 px). Right: the logo. |
| **TabBar** | Floating rounded bar (`#150C20`, border, shadow) with 5 tabs: Home, Events, Map, Passes, Profile. Active tab: the icon sits in a 48×28 purple pill and the label goes bold white. Inactive tabs are muted. |
| **EventCard** | Card with the **4:5 poster on top** (whole, "contain"), then the event name (2 lines max), a status badge (● LIVE / Registered / Registration open / Coming soon / Registration closed), a clock icon with the time, and a pin icon with the venue. If there's no poster: an Indigo Ink fill with two faint Lavender circles and an image icon. |
| **Skeleton** | Pulsing grey blocks in the shape of the content while loading. |
| **Empty / error state** | Centred 64 px icon circle (Lavender or rose at 12%), 18 px title, 13 px muted message, optional outline button. |
| **Marquee** | A horizontal row that slides left by itself in a loop, like the website's sponsor strips. It bleeds edge to edge. |
| **Person tile** | Fixed 132 px wide card: a 76 px round photo with a **2 px Lavender ring** (or Lavender initials on Indigo Ink if there's no photo), the name (2 lines), and "designation, organisation" (2 lines, 11 px muted). Tapping opens a bottom sheet with the photo, bio and a LinkedIn button. |
| **Sponsor logo** | Square **white** rounded box (radius 12) with the logo fitted inside. It opens the sponsor's website if there is one. |
| **Bottom sheet** | `#150C20`, top corners rounded 24, 60% black backdrop, X button top right. |

---

## 5. Screens, in detail

Wireframes are rough. ▢ = card, ( ) = pill, ◯ = round.

### 5.1 Onboarding (first launch only)
Three swipeable slides, each with a big Lucide icon in a circle, a title and a subtitle, page dots, and Skip / Next buttons:
1. Rocket: "Where ideas meet investors" / "Pitch, network and learn from founders who have done it."
2. CalendarDays: "Never miss an event" / "Every talk, workshop and competition, in one schedule."
3. QrCode: "Your pass, in your pocket" / "Walk in with a QR pass. No printouts needed."

### 5.2 Login / Sign up
- The logo, then a segmented control: (Login | Sign up).
- Fields with 14 px radius on card fill: email, password (with show/hide eye), and for sign-up also name, confirm password and an optional referral code.
- A purple pill "Login" button, "Forgot password?", then a white pill "Continue with Google" with the coloured G.

### 5.3 Home (main tab)
```
◯ KC  Hello              [E-SUMMIT '27 logo]
      Kinjal

WELCOME TO                              ← 12 px caps, muted
E-Summit '27                            ← 40 px bold, "'27" in Lavender
2 days · 12 events                      ← muted

▢ PURPLE CARD (#65279C) ─────────────────
  SUMMIT STARTS IN
  [ 34 ] [ 05 ] [ 12 ] [ 48 ]           ← Indigo Ink boxes, white numbers
   DAYS   HRS   MIN   SEC               ← Lavender unit labels
  ( Get your pass )                      ← white pill button
─────────────────────────────────────────

Investors                       See all
  Past investors                        ← muted label
  ▢◯▢ ▢◯▢ ▢◯▢ →  (slides on its own)    ← person tiles

Speakers                        See all
  ▢◯▢ ▢◯▢ ▢◯▢ →                          ← this year (when there are any)
  Past speakers
  ▢◯▢ ▢◯▢ ▢◯▢ →

Sponsors                        See all
  Past partners
  [□] [□] [□] [□] →                      ← white square logo boxes, sliding

Happening now
  ▢ poster ▢   ▢ poster ▢               ← two EventCards side by side
  Name          Name
  (● LIVE)      (Registration open)
  🕒 10:00      🕒 12:00
  📍 VLTC       📍 OAT

        ( 🏠  📅  📍  🎟  👤 )            ← floating tab bar
```
Sections that only sometimes appear:
- A "Complete your profile" banner card.
- A "Vote for creators" card.

The Investors, Speakers and Sponsors blocks each hide when there is no data.

### 5.4 Events (tab)
- Header, a 28 px "Events" title, and a search field.
- Filter chips: *When* (All · Day 1 · Day 2 · Other dates · Coming soon) and *Show* (All · Registered · Open).
- A **2-column grid of EventCards** (4:5 posters).

### 5.5 Event page
- A full-width banner image at the top, or a purple fill with a decorative circle. Over it sit round back, share and bookmark buttons, a date badge and the title.
- An info grid of small cards: date, time, venue, seats / team size. Then "Who can join".
- An action area, which changes with the user's state:
  - a "Register" purple button
  - or "Create team" / "Join with code"
  - or a team card listing members (crown icon for the leader)
  - or "Registration closed", etc.
- The formatted description, documents (rows that open in the browser), and a "Your rounds" card: numbered rows with state text and icons (lock, check, cross).

### 5.6 Map (tab), called "Venue Map"
- Subtitle: "Tap a place to see it in Google Maps."
- A list of **VenueCards**, one per campus place (gate, auditorium, canteen, hostel, parking, medical…). Each has:
  - a 40 px **purple circle with a MapPin icon**
  - the name (18 px bold) and the category / description (muted)
  - "Tap to open in Maps" (12 px Lavender)
  - a small purple **"Directions"** pill button
- There is no map picture; tapping opens Google Maps.

### 5.7 Passes (tab)
- **No pass bought (current state):** a centred Ticket icon in a circle, "Coming Soon", and "E-Summit '27 passes will be available here soon."
- **Catalog (later):** one card per pass with the name, price in ₹, valid days ("Day 1 · 16 Jan"), perks, and a button ("Buy on website" / "On sale soon" / "Sold out"). Passes are bought on the website, never in the app.
- **Has a pass:** a big **gradient card** (purple → indigo, radius 24) with:
  - the summit name, the tier name (32 px bold) and an "Active" mint badge
  - the QR code in a white rounded box
  - the holder name, the pass code (letter-spaced), a dashed divider, and "Show this at the gate"

  Below it, a "Your pass includes" card shows the perks in 2 columns with Lavender round check marks.

### 5.8 Profile (tab)
- A title bar: "Profile" on the left, the logo on the right.
- A user card: Lavender initials avatar, name, institute, a pass-tier badge, and a white QR button.
- Stats row: **Registered** · **Saved** (big number + label).
- A menu card with rows: icon in a Lavender-tint circle, label, and a chevron:
  - My registered events
  - Saved events
  - Notifications
  - Help & FAQ
  - Scan passes (volunteers only)
- An outlined rose "Log out" button.

### 5.9 Speakers / Investors (opened from Home "See all")
- A back button, the logo, and a 28 px title.
- Segmented tabs (This year | Past speakers). They only show when both groups exist.
- A **2-column grid of person tiles**. Tapping one opens the bio sheet.

### 5.10 Sponsors (opened from Home "See all")
- A title, then groups by tier ("Title Sponsor", "Gold"… or "Partners"), then "Past partners".
- A **3-column grid of square white logo boxes**.

### 5.11 Others
- **My events:** a grid of EventCards.
- **Complete profile:** a long form.
- **Help:** a placeholder for now.
- **Scanner:** full-screen camera with a Lavender-outlined scan window and a result bottom sheet.

---

## 6. What might be making it look "AI-generated"

These are our own guesses, so you can confirm or reject them:
1. **One card style everywhere.** Almost every surface is the same `#150C20` box with a 1 px border and a 20–24 radius, so nothing stands out and there's no hierarchy.
2. **Pills everywhere.** Buttons, chips, badges, tabs and segments are all full pills, and Lavender pill badges are on everything.
3. **Icons in tinted circles.** A generic Lucide icon inside a purple or 12% Lavender circle (Map cards, Profile menu, empty states, onboarding) is a very common template look.
4. **Decorative faint circles** on placeholders and the event banner.
5. **Flat colour use.** The palette is basically one purple, one indigo and one lavender, with very few in-between shades. There are no subtle gradients, no tonal surfaces and no glow.
6. **The Space Grotesk + Inter pairing** and ALL-CAPS letter-spaced kicker labels ("WELCOME TO") are very common in generated designs.
7. **Same spacing and layout rhythm** on every screen: title, card, card, card.
8. **Emoji-like status dots** ("● LIVE").

---

## 7. Constraints for any suggestion

- **React Native + Expo Go:** no custom native modules.
  - Available: `expo-linear-gradient` (gradients), `react-native-reanimated` (animation), `react-native-svg` (shapes and patterns), `expo-blur` only if added, any Google Font via `@expo-google-fonts`, and images and PNG/SVG assets.
  - **Not available:** CSS-only effects like `backdrop-filter` everywhere and complex box-shadows (Android shadows are limited), plus web-only libraries.
- **Keep:** the dark theme, the brand purple family, the logo, the 5 tabs (Home, Events, Map, Passes, Profile), the 4:5 posters shown whole, and 44 px touch targets with readable contrast (WCAG AA).
- Swapping icon sets is fine if it's a React Native package (for example Phosphor, Tabler, Iconoir or Hugeicons), or custom SVG icons.
- Content is live and unpredictable: missing photos and logos, long names, 0 to 20 items.

---

## 8. What we'd like from you

1. **A short critique** of the current UI from the screenshots and this file: what looks generic or templated, and why.
2. **A visual direction**, in 2–3 sentences, that fits an entrepreneurship summit at an Indian engineering college. Premium and energetic, not corporate-boring.
3. **Mock-ups to look at.** Make HTML/CSS mock-ups of phone screens (about 390 × 844), shown **side by side: current vs proposed**, for:
   - Home (the whole scroll)
   - Events grid + one EventCard close up
   - Event page
   - Map (Venue Map list)
   - Profile
   - Pass card

   Use the real copy above. Use placeholders for posters and photos.
4. **An updated token table:** the new colour shades (with hex values and what each is for), the type scale and fonts, radii, shadows/glows and the icon set, written so a developer can paste them into `colors.ts`, `fonts.ts` and `radius.ts`.
5. **A per-component change list** (Card, Button, Badge, Chip, EventCard, PersonTile, SponsorLogo, VenueCard, TabBar, Header, CountdownCard, PassCard, empty states), each with concrete values. We'll hand this to another Claude that edits the code.

Please keep every proposal buildable in React Native under the constraints in section 7.
