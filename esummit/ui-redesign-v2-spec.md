# E-Summit '27 App: Redesign v2 Spec

> **For the Claude editing the code:** This is a **visual and motion restyle only**. Keep all data, navigation, registration/team logic, pass states, the scanner, auth and SDUI home sections exactly as they are. The reference is the **"Redesign v2"** column on the design canvas (the person will attach screenshots). This file replaces `ui-redesign-spec.md`.

---

## 1. Direction

**A night-time summit stage at MNIT Jaipur.** Deep plum darkness, with Rebecca Purple used like stage lighting: only on the one action that matters, with a soft glow. Posters, faces and logos provide the colour; the UI recedes into tonal surfaces.

The app mixes three surface treatments, each with a clear job:

| Morphism | Used for | Never used for |
|---|---|---|
| **Liquid glass** (blur + tint + hairline + top highlight) | Things that float over content: tab bar, action dock, bottom sheets, back/share buttons over images, status pills over posters, name plates over speaker photos | Cards, lists, plain backgrounds |
| **Tactile, soft-skeuo** (3-stop gradient, top highlight, inner bottom shade, coloured drop shadow, pressed state) | The primary button on each screen, the selected date tile, the "Show my pass" button | Secondary actions, chips, list rows |
| **Flat tonal** (solid plum surfaces, no border) | Content: lists, fact strips, cards | — |

**Signature motif: the jaali.** This is the pierced-stone lattice of Jaipur's Hawa Mahal windows, drawn as an 8-point-star grid. It is used in exactly three places:
- the Home stage (≈7% opacity, fading downward);
- the pass ticket (≈13%, as a security print);
- the Login/Onboarding hero.

Don't put it anywhere else.

Banned (these read as generated):
- ALL-CAPS letter-spaced labels;
- meta strings joined with " · ";
- "→" appended to button text;
- icons inside tinted circles in lists;
- decorative blobs;
- one card style for everything.

---

## 2. Tokens

### `src/theme/colors.ts`

```ts
export const palette = {
  ink: '#07040B',        // background
  night: '#0E0817',      // hero / stage surface
  plum: '#171026',       // content surfaces (lists, cards, inputs)
  aubergine: '#22163A',  // raised surface: secondary buttons, icon wells
  line: '#241A36',       // dividers inside surfaces
  indigo: '#3D1269',     // Indigo Ink: ticket, placeholders
  violet: '#4E1A80',     // mid shade: ticket gradient, placeholders
  rebecca: '#65279C',    // Rebecca Purple: primary actions
  orchid: '#8C4FD0',     // top-lit highlight of tactile buttons, spotlight, tab glow
  lilac: '#B9A3DE',      // accent text, links, times, prices
  lavender: '#D8D2DC',   // icons, selected states, avatar fill
  snow: '#FAFAFA',
} as const;

export const colors = {
  background: palette.ink,
  stage: palette.night,
  surface: palette.plum,
  surfaceRaised: palette.aubergine,
  divider: palette.line,
  primary: palette.rebecca,
  accent: palette.lavender,
  accentText: palette.lilac,
  text: '#FAFAFA',
  textSecondary: '#C2B8CE',
  textTertiary: '#8F84A3',
  textDisabled: '#7D7292',
  chevron: '#5E5374',
  success: '#7EE2A8',
  danger: '#FF9B9B',
  warning: '#FFC46B',
  onAccent: palette.aubergine,      // text on lavender
} as const;

export const glass = {
  tint: 'rgba(23,16,38,0.58)',      // over posters/photos
  tintBar: 'rgba(14,8,23,0.72)',    // tab bar / action dock
  tintSheet: 'rgba(23,16,38,0.86)', // bottom sheets
  border: 'rgba(216,210,220,0.14)',
  highlight: 'rgba(255,255,255,0.08)', // 1px top inner line
  blurIntensity: 40,                // expo-blur intensity (~18px)
  fallback: 'rgba(14,8,23,0.94)',   // when blur is unavailable / reduce transparency
} as const;

export const tactile = {
  gradient: ['#8C4FD0', '#65279C', '#55208A'],   // locations [0, 0.55, 1], top to bottom
  highlight: 'rgba(255,255,255,0.35)',           // 1px top border
  shade: 'rgba(0,0,0,0.25)',                     // 2px bottom inner shade
  shadow: { shadowColor: '#65279C', shadowOpacity: 0.8, shadowRadius: 12, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
} as const;

export const placeholderTones = ['#3D1269', '#2A0D4A', '#4E1A80', '#22163A'] as const;
export const ticketGradient = ['#4E1A80', '#3D1269', '#2A0D4A'] as const; // 160deg
export const spotlight = { color: '#8C4FD0', opacity: 0.42 };            // radial, from top centre of the stage
```

### Fonts

- **Display and numbers:** **Big Shoulders**, a condensed poster face for times, countdowns, prices, titles and the ticket. Get it from `@expo-google-fonts/big-shoulders-display` (weights 600/700/800), or bundle the TTFs from Fontsource.
- **Body:** **Hanken Grotesk** (`@expo-google-fonts/hanken-grotesk`): 400/500/600/700.
- Numbers use `fontVariant: ['tabular-nums']`.
- Sentence case everywhere. No ALL-CAPS kickers.

| Role | Font | Size / line height |
|---|---|---|
| Countdown digits | Big Shoulders 800 | 34 / 34 |
| Home title "E-Summit ’27" | Big Shoulders 800 | 58 / 55 |
| Screen title | Big Shoulders 800 | 46 / 46 |
| Onboarding title | Big Shoulders 800 | 48 / 46 |
| Ticket tier | Big Shoulders 800 | 44 / 42 |
| Event page title | Big Shoulders 800 | 34 / 35 (left-aligned) |
| Price | Big Shoulders 800 | 40 / 36 |
| Section title | Big Shoulders 700 | 24–30 / 1.0 |
| Schedule time | Big Shoulders 700 | 19–24 / 1.0 |
| Body / list | Hanken 500–600 | 15 / 22 |
| Secondary | Hanken 400 | 13–14 / 19 |
| Tab label | Hanken 500 (active 700) | 11 / 14 |

### Radius (hierarchy, not one value)

`ticket 26 · stage/hero bottom 32 · sheets & tab bar top 24–28 · large cards 20–24 · lists 18 · tiles 16 · inputs 16 · small chips 10 · buttons & pills 999`

### Icons

- **lucide-react-native**, stroke width **1.75** (active tab **2.25**, scaled 1.12 with the purple glow).
- List icons are bare lavender icons, with no container.
- Containers are allowed only for:
  - Map quick tiles (`surface`, radius 16);
  - icon buttons (44 px circles, `surfaceRaised` or glass).

---

## 3. Building the morphisms in React Native

- **Glass:** `BlurView` from **expo-blur** (in Expo Go on SDK 57) with `intensity={glass.blurIntensity}` and `tint="dark"`.
  - On Android, use `blurMethod="dimezisBlurView"` with a `BlurTargetView` around the content being blurred.
  - Layer a `View` with `glass.tint` + 1 px `glass.border` + a 1 px top `glass.highlight` on top.
  - If `AccessibilityInfo.isReduceTransparencyEnabled()` is on, or blur is unavailable, use `glass.fallback`.
  - Optional on iOS 26: `GlassView` from **expo-glass-effect** for the tab bar only.
  - Max **3 glass layers on screen** (performance).
- **Tactile button:**
  - `expo-linear-gradient` with `tactile.gradient` and `borderTopWidth: 1` in `tactile.highlight`;
  - an inner 2 px bottom view in `tactile.shade`;
  - `tactile.shadow` on the wrapper.
  - Pressed state: scale 0.97 and translateY +1 (Reanimated `withSpring`, damping 18, stiffness 320), shadow radius 12 → 4, `Haptics.impactAsync(Light)`.
- **Jaali:** a `react-native-svg` `<Pattern>` 36×36 with path `M11 11h14v14H11z M18 8 L28 18 L18 28 L8 18Z M0 18H8 M28 18H36 M18 0V8 M18 28V36`, stroke lavender. Fade it downward with a `<Mask>` linear gradient.
- **Spotlight:** an SVG `RadialGradient` at the top centre of the stage (orchid 42% → rebecca 12% → transparent). It's the only gradient wash in the app.

---

## 4. Motion (Reanimated; every item respects `useReducedMotion()`)

| Where | What | Spec |
|---|---|---|
| Home countdown | Each changing digit rolls up | translateY −1 line, 280 ms `Easing.out(cubic)`, per digit, every second |
| "Live" dot | Ring ping | ring scale 0.6 → 1.6, opacity 0.9 → 0, 1.8 s loop |
| Pass ticket | **Holographic sheen**: proves the pass is live, not a screenshot | diagonal light band (lilac/white/mint at ≤28%) sweeping left to right, 4.5 s loop with pauses. Optional: drive its position from `expo-sensors` DeviceMotion tilt |
| Pass screen | Brightness up | `expo-brightness` to 1.0 while focused (existing) |
| Buttons, tiles, cards | Press | scale 0.97–0.98, spring |
| Bookmark | Pop | icon scale 0.6 → 1, spring overshoot |
| Bottom sheets | Slide up | spring, damping 18, stiffness 180; backdrop fades in 250 ms |
| Tab bar | Glow + top line slide | keep the current implementation |
| Onboarding art | Rise in per slide | translateY 14 → 0 + fade, 500 ms |
| Skeletons | Shimmer | `surface` → `surfaceRaised` sweep, 1.2 s |

Don't add fade-and-slide entrances to every section. The countdown and the pass sheen are the only motion nobody triggered.

---

## 5. Screen by screen

- **Home** (scrolls under the glass tab bar):
  - **Stage** (`stage` bg, bottom radius 32, spotlight + jaali):
    - Header row: avatar + "Hi, Kinjal" / logo.
    - "16–17 January 2027, MNIT Jaipur" (`textSecondary` 14.5).
    - **"E-Summit ’27"** in Big Shoulders 58. Fix the "’27 2027" bug in `Welcome.tsx`.
    - "2 days, 12 events".
    - Then a **compact countdown bar** (ink at 45% with a 1 px hairline, radius 18): "Starts in" over `33d 12h 34m 59s` in Big Shoulders 34 (seconds in lilac and rolling, units in 11 px Hanken), with a tactile **Get pass** on the right (no wrap).
  - **Up next for you:** one surface list, at most 3 rows, sorted by start time. It shows **only the events the user registered for, plus speaker sessions** (talks, keynotes, panels, fireside chats).
    - Each row: time (Big Shoulders 23) + AM/PM, name, then a tag ("✓ Registered" or "🎙 Speaker session" as a lucide `Check` / `Mic` icon + text) and the venue. If the event is live, the venue becomes "Live in VLTC" in mint with the ping dot.
    - Subtitle: "Events you registered for, plus speaker sessions". When logged out: "Speaker sessions. Log in to see the events you registered for." and only speaker sessions show.
    - Hide the whole block when there's nothing upcoming.
    - **Data note:** the API has no event type, so speaker sessions are found by matching this year's speakers' `talkTitle` to the event name, or by keywords in the name (keynote, talk, fireside, panel, in conversation, speaker session, masterclass). Keep the keyword list in one constant.
  - **Speakers 2027:** 3:4 portrait tiles (118×156, radius 18) with glass name plates and "See all". **Render this block only when this year's speakers are published on the website and returned by the API (list not empty).**
  - **Past speakers:** always shown below it when the data exists. The same tiles on `surface` with a 1 px `divider` ring and a small glass year chip (e.g. "2026") top-left, **only when the person has a year**. The API sends only `isPast`, so add an optional `year` to `PersonSchema`; the chip appears by itself once the backend sends it. "See all" opens the Speakers screen on the Past tab.
  - **Sponsors:** white 104×56 logo tiles. Investors follow the same pattern as speakers (this year, then past) if you keep them on Home.
- **Events:**
  - Title "Events" + logo, then a filled search field.
  - **Date tiles** (64×64): "All", "16 / Day 1", "17 / Day 2", "Other", "Soon". The selected one is tactile.
  - Count + underline tabs All / Registered / Open.
  - Grid card order: the 4:5 poster (radius 18, nothing on top of it), then the **event name** (15/600, 2 lines), then the **status** as a 6 px dot + text (Live with ping in mint, Registration open in mint, Registered in lavender, Coming soon in `textSecondary`), then the **time** in Big Shoulders 19 lilac + venue in `textTertiary`.
- **Event page** (based on the Improved layout):
  - **Banner 250 px:** the poster shown whole (`resizeMode="contain"`), centred over a blurred, stretched copy of itself (`blurRadius` ≈ 36), with a fade into the background at the bottom. Glass back/share/bookmark buttons; bookmark pops when saved.
  - **Title block, left-aligned,** overlapping the banner by 26 px: lilac "Day 1, Saturday 16 January", then the title in Big Shoulders 34.
  - **Info list** (one surface, dividers, bare lavender icons):
    - Clock: "10:00 AM to 1:00 PM" + "Saturday 16 Jan, IST".
    - Pin: "VLTC" + the full name + a raised "Directions" pill.
    - People: "Teams of 2 to 4" + "Open to all college students".
  - **Registration card** (highlighted: plum gradient + 1 px violet ring):
    - Top row: ping dot + "Registration is open" and "42 of 100 seats left".
    - Tactile "Create a team".
    - Two soft pills: "Join with code" (key icon) and "Register alone" (user icon).
    - Every registration state uses this card.
  - **About** (Big Shoulders 22 heading). No sticky dock on this screen.
- **Campus (Map):**
  - Title "Campus" + logo, then search.
  - **5 filter tiles** (All, Venues, Food, Help, Stay; 72 px tall). The selected tile is tactile.
  - **"All" shows one plain list, not divided into sections.** The tiles already do the grouping. Picking a tile filters the same list and changes the heading ("All places", "Venues", "Food", "Help and safety", "Stay") with a count.
  - Each row: a bare lavender category icon, the name, a description, and a 44 px raised directions button. Tapping the row opens Google Maps.
- **Passes:**
  - **Ticket**: an indigo-violet gradient top with jaali and the holo sheen.
    - Top row: "E-Summit ’27, MNIT Jaipur" + "Active" with ping.
    - Tier name in Big Shoulders 44.
    - Holder / Pass code / Valid.
  - Perforation with 24 px notches. White stub with the QR, "Show this at the gate", and "Works offline. The shine moves, so a screenshot won't pass."
  - Catalog: price in Big Shoulders lilac; the stay tier is highlighted with a tactile CTA; "Buy on the website" with an external-link icon.
  - Coming soon: an outlined jaali ticket drawing + "Passes go on sale soon".
- **Profile:**
  - An **attendee badge**: a purple band with a lanyard slot and "Attendee", a squircle avatar overlapping the band, a tactile "Show my pass", the name in Big Shoulders, the institute, and inline stats (4 registered / 6 saved).
  - Then two plain lists. Log out is the last row, in danger colour.
- **Speakers:** underline tabs; 2-column 3:4 portraits with glass name plates; the bio in a glass bottom sheet (spring).
- **Onboarding:**
  - Segmented progress + Skip. Copy from the brief.
  - Slide 1: a jharokha arch filled with jaali + spotlight, and a glass "Pitch Perfect, Live in VLTC" card.
  - **Slide 2: keep the current art** (purple circle, lavender circle, ring, calendar tile).
  - Slide 3: a tilted mini ticket with the sheen.
  - Tactile Next / Get started.
- **Login:**
  - A stage hero with jaali + spotlight and the logo centred.
  - "Welcome back" in Big Shoulders. Google first, then "or use your email".
  - Filled inputs with a floating label and a lilac focus ring. Tactile Log in. "New here? Create an account" at the bottom.
  - Keep the password rules and referral code.

---

## 6. Quality floor

- Contrast: all text ≥ 4.5:1 on its surface. `textTertiary` is only for ≥ 12 px secondary info.
- 44 px minimum touch targets.
- Reduce Motion: no countdown roll, no ping, no sheen (keep a static ticket).
- Reduce Transparency: glass falls back to a solid fill.
- Test the glass and the sheen on a mid-range Android phone. If frames drop, lower the blur or use the fallback.
