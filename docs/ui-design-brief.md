# E-Summit '27 App: UI Design Brief (Redesign v2)

> **For anyone reading this, people or AI:** this describes the app's current design after Redesign v2 (December 2026). The full reference, with every screen's exact layout, is [`esummit/ui-redesign-v2-spec.md`](../esummit/ui-redesign-v2-spec.md). The code source of truth is `esummit/src/theme/`. Screenshots are the truth for how things look, and this file gives the values behind them.

---

## 1. What the app is

- The **official mobile app for E-Summit '27**, the entrepreneurship summit run by **E-Cell, MNIT Jaipur**, on **16–17 January 2027** on campus.
- **Users:** students, founders, and volunteers or admins who scan passes at the gate.
- **What they do in it:** browse and register for events, see speakers, investors and sponsors, find places on campus, and show their pass at the gate.
- **Tech:** React Native (Expo SDK 57, runs in Expo Go), dark theme only. All content is live from the summit website's API, so every screen copes with missing photos, long names and empty lists.

**Direction in one line:** a night stage in Jaipur. Deep ink and plum surfaces, Rebecca Purple light, a Hawa Mahal lattice (jaali) as the one ornament, condensed poster-style headlines, and a real-feeling ticket.

---

## 2. Brand assets (kept)

- **Logo:** the "E-Summit '27" wordmark (1200 × 351). It's top right on tab screens and centred in the Login hero.
- **Brand purples:** Rebecca Purple `#65279C`, Indigo Ink `#3D1269`, Lavender `#D8D2DC`.
- **Event posters:** 1080 × 1350 (4:5), always shown whole and never covered by text.

---

## 3. Typography

| Role | Font | Size / line height |
|---|---|---|
| Home title | Big Shoulders 800 | 58 / 55 |
| Screen title (Events, Campus, Passes, Profile, Speakers) | Big Shoulders 800 | 46 / 46 |
| Onboarding title | Big Shoulders 800 | 48 / 46 |
| Ticket tier | Big Shoulders 800 | 44 / 42 |
| Price | Big Shoulders 800, tabular numbers | 40 / 36 |
| Event page title | Big Shoulders 800 | 34 / 35 |
| Countdown digits | Big Shoulders 800, tabular numbers | 34 / 34 |
| Section title | Big Shoulders 700 | 26 / 26 |
| Card time | Big Shoulders 700, tabular numbers | 19 / 19 |
| Body | Hanken Grotesk 500 | 15 / 22 |
| Secondary | Hanken Grotesk 400 | 13.5 / 19 |
| Tab label | Hanken Grotesk 500 (700 when active) | 11 / 14 |

- **Fonts:** `@expo-google-fonts/big-shoulders` and `@expo-google-fonts/hanken-grotesk`. Inter and Space Grotesk were removed.
- **Case:** sentence case everywhere, with no ALL-CAPS or letter-spaced labels.

---

## 4. Colour tokens (`src/theme/colors.ts`)

| Token | Value | Used for |
|---|---|---|
| `background` | `#07040B` ink | page |
| `stage` | `#0E0817` night | Home stage, Login hero |
| `surface` | `#171026` plum | lists, cards, inputs |
| `surfaceDim` | `#120C1E` | Campus places list |
| `surfaceRaised` | `#22163A` aubergine | soft buttons, chips, raised icon buttons |
| `divider` | `#241A36` | inset list dividers |
| `primary` | `#65279C` Rebecca Purple | tactile buttons, big circles |
| `accent` | `#D8D2DC` lavender | icons, underlines, avatar |
| `accentText` | `#B9A3DE` lilac | links, times, prices, focus ring |
| `text` | `#FAFAFA` snow | main text |
| `textSecondary` | `#C2B8CE` | second lines, body copy |
| `textTertiary` | `#8F84A3` | counts and hints, 12px and up only |
| `chevron` | `#5E5374` | row chevrons |
| `success` / `danger` / `warning` | `#7EE2A8` / `#FF9B9B` / `#FFC46B` | status text |
| `tints.*` | the same colours at 14% | badge fills |
| `onAccent` | aubergine | text on lavender |
| `onLight` | ink | text on white (logo tiles, ticket stub) |

**Placeholders:** `placeholderTone(id)` returns the same one of 4 deep purples for the same item, used when there is no photo or poster.

---

## 5. Radii, spacing, icons

- **Radius hierarchy:**

  | Element | Radius |
  |---|---|
  | ticket | 26 |
  | Home stage bottom | 32 |
  | sheets | 28 |
  | tab bar top | 24 |
  | large cards | 24 |
  | cards | 20 |
  | lists, posters | 18 |
  | tiles, inputs | 16 |
  | chips, badges | 10 |
  | buttons | pill |

- **Spacing:** 4pt scale, 20px screen padding, 28px between Home sections, 12px grid gutters. Touch targets are at least 44px.
- **Icons:** `lucide-react-native` with `strokeWidth = iconStroke` (1.75); the active tab uses `iconStrokeActive` (2.25). List icons are bare, never in a tinted circle.

---

## 6. Materials (the "morphisms")

| Material | Component | Where | How |
|---|---|---|---|
| **Liquid glass** | `Glass` | tab bar, bottom sheets, name plates on photos, year chips, event page buttons | iOS: `expo-blur` + tint + 1px border + top highlight. Android or Reduce Transparency: solid `glass.fallback` |
| **Tactile** | `TactileButton`, selected date/filter tiles, checkbox | the single main action of a screen | orchid → Rebecca → deep purple gradient, 1px top highlight, bottom shade, coloured shadow; presses to 0.97 with a light haptic |
| **Soft** | `SoftButton`, `IconButton` (raised) | every secondary action | aubergine pill, lavender icon |
| **Flat** | `surface` blocks | all content lists and cards | no borders; inset dividers |
| **Jaali** | `Jaali` | Home stage, pass ticket, Login hero, onboarding | 36px lattice of 8-point stars at 7–13%, optional fade |
| **Spotlight** | `Spotlight` | Home stage, Login hero, onboarding window | radial orchid wash from the top centre |
| **Ticket** | `PassCard` | Passes | gradient top + jaali + moving sheen, notched perforation, white QR stub |

---

## 7. Motion

| What | Motion | Reduced motion |
|---|---|---|
| Press (cards, buttons) | spring to 0.98 (0.97 for buttons), damping 18, stiffness 320 | no scale |
| Tab change | indicator springs; icon glow fades over 220ms; selection haptic | instant |
| Underline tabs | 22×2 lavender line springs between tabs | instant |
| Countdown | digits roll (280ms, ease out) | digits just change |
| Live | 6px dot with an expanding ring, 1.8s loop | static dot |
| Skeletons | surface ↔ raised shimmer, 1.2s | static |
| Pass sheen | diagonal band sweeps 1.6s, pauses 2.9s | no sheen |
| Sheets | spring up (damping 18, stiffness 180), backdrop fades 250ms, swipe down to close | no spring |
| Inputs | floating label rises over 180ms | instant |
| Onboarding | art rises 14px and fades in over 500ms | none |
| Marquee rows (Home people / sponsors) | slide on their own; hold stops, swipe scrolls, release resumes | still |

---

## 8. Screens (one line each; details in the spec)

- **Home:**
  - stage (greeting, date and venue, title, event count, rolling countdown, "Get pass")
  - complete-profile banner
  - Up next for you
  - Investors, then Speakers (this year, then past), then Sponsors, as auto-sliding rows
  - vote card
  - Events (Genisys and Founders' 10, plus See all)
- **Events:** title and logo, filled search, 64px date tiles, count plus underline tabs, a 2-column grid of borderless poster cards with a status line, time and venue.
- **Event page:**
  - blurred poster banner with the poster in front, and glass back / share / bookmark
  - day line and title
  - info list
  - a single registration card that holds every state
  - About, rounds and documents
- **Campus (Map tab):** title, search, 5 equal filter tiles, then one list (never split by category) with icon, name, description and a directions button.
- **Passes:** the ticket with QR and "Your pass includes"; otherwise catalog cards (stay tier highlighted), or "Passes go on sale soon".
- **Profile:** attendee badge (lanyard band, squircle avatar, Show my pass, inline stats), then two lists with Log out in red.
- **Speakers / Investors / Sponsors:**
  - back button, big title, underline tabs
  - 3:4 portrait tiles with glass name plates, and a glass bio sheet
  - white sponsor logo tiles grouped by tier
- **Onboarding:** progress segments, jharokha window / circles / tilted mini ticket art, big titles, tactile button.
- **Login:** stage hero with the logo, Google first, "or use your email", floating-label inputs, tactile button, mode switch link.
- **Others:**
  - My events: card grid
  - Emergency contacts (`/help`): a list with Call / WhatsApp / Email soft buttons; shows "Contacts coming soon" until the AppHelpContact endpoint exists
  - Scanner: glass result sheet, lavender window corners
  - 404 and empty/error states: bare icon, title, one line, soft action

---

## 9. Rules (also at the top of `src/theme/index.ts`)

1. Sentence case. No ALL-CAPS, no letter-spaced labels.
2. No " · " joins in text; no "→" in buttons.
3. lucide icons with `iconStroke`; list icons are bare.
4. Glass only on layers that float over content. No more than 3 glass layers on screen on Android-heavy screens.
5. One TactileButton per screen (the main action). Everything else is a SoftButton or a text link.
6. Hex and rgba values only in `src/theme`.
7. Posters are never covered: no scrims or text on them.
8. Every motion respects Reduce Motion; every Glass respects Reduce Transparency.

---

## 10. Constraints

- **Expo Go:** no custom native modules. Available: `expo-linear-gradient`, `expo-blur`, `react-native-reanimated`, `react-native-svg`, `expo-haptics`, Google Fonts.
- **Keep:** dark theme, the brand purples, the logo, the 5 tabs (Home, Events, Map, Passes, Profile), whole 4:5 posters, 44px touch targets, WCAG AA contrast.
- **Content is live and unpredictable:** from 0 to 20+ items, any of which may lack photos or descriptions.
