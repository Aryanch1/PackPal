# PackPal — Design

Figma: https://www.figma.com/design/WbupxdP4kGiK3x0lRXhEeE ("PackPal — Daily App"; file created, canvas population blocked by the Figma MCP Starter-plan tool-call limit, so this file is the source of truth).

## Identity

**Travel desk / packing table.** The app should feel like a well-kept
packing table the night before a trip: warm sand paper, one deep teal
pen, a coral paper plane folded on the corner. Tone: calm competence —
the trip is already half packed before you start. Every list item
carries a quantity and a one-line reason, so nothing on the list is a
mystery and nothing important is missing.

Deliberately unlike CarCare (app #16):

| | CarCare | PackPal |
|---|---|---|
| Palette | asphalt ink `#171A21` + signal yellow `#FACC15` | warm sand `#F5EFE4` + deep teal `#0F766E`, sun coral `#F97316` as a small highlight |
| Display font | Barlow Condensed | Zilla Slab 700 |
| Navigation | flat labelled bottom tab bar | TOP segmented tabs (Trips / Templates / Settings) + slim left rail ≥840dp, NO bottom tab bar |
| Home | gauge-cluster data hero + car photo | typographic hero "Never forget a thing." + next-trip countdown card + suitcase-fill progress + trip cards + category quick chips |
| Refresh motif | speedometer needle sweep | paper plane that flies in and loops as you pull |
| Detail screens | urgency banner takeover | full-screen takeovers with a big teal header banner |
| Imagery | generated car photos | one generated suitcase flat-lay photo + suitcase icon with paper plane |

## Tokens

- Sand paper: `#F5EFE4` (ground), deep `#EFE6D2`
- Deep teal: `#0F766E` (the ONE accent), deep `#0B5E57`, soft `#CCFBF1`, pale `#F0FDFA`
- Sun coral: `#F97316` (highlights only: paper plane, DEMO badge edge, packed tick), deep `#EA580C`, soft `#FFEDD5`
- Ink: `#1F2A26`, soft `#3A4A44`, light `#5B6B64`
- Status: ok teal `#0F766E`, warn `#D97706`, error `#DC2626`, success `#15803D` (with soft tints)
- Radii: cards 30px, sheets 38px, pills fully round, inputs 24px
- Display type: Zilla Slab 700 for big numbers and titles; body on system font
- Shadows: card (ink, 10/24), glow (teal, 8/18) on primary buttons

## Screen inventory

1. **Splash** — sand screen, teal suitcase + coral paper plane icon (asset).
2. **Welcome gate** — deep teal hero, Continue with Google / Create account /
   Log in / Forgot password / Continue without an account (guest, per-visit only).
3. **Trips home** (`/`) — typographic hero "Never forget a thing.", next-trip
   countdown card (big teal days number + suitcase-fill progress), suitcase
   flat-lay photo card, category quick chips, trip cards (destination, type,
   dates, progress bar, Pack / Details), recent activity with one-tap re-open,
   "+ Plan a new trip" CTA. Top segmented tabs on compact; left rail ≥840dp.
   Pull-to-refresh: paper plane flies and loops; web header refresh button
   replays the same flight.
4. **New trip** (`/new`) — destination, start/end dates (YYYY-MM-DD), trip-type
   chips (Beach / Business / City / Mountain / Family), travelers stepper,
   weather chips, "Build my packing list" (LIVE AI or DEMO badge on the result),
   plus "start from a template" rows. Validation errors in place.
5. **Pack checklist** (`/pack/[id]`) — full-screen takeover, big teal header
   banner (destination, dates, progress), category sections with check-off
   circles, quantity pills, "why" lines, delete per item, add-custom-item card
   (name + category chips + quantity stepper), save-as-template card. 100%
   shows the "Suitcase full" cheer.
6. **Templates** (`/templates`) — template cards (name, type, item count,
   per-category counts, DEMO badge), "Use template" opens an inline apply form
   (destination + dates) and creates the trip; delete per template; empty state
   with a CTA to plan a trip.
7. **Trip detail** (`/trip/[id]`) — teal banner summary, big progress number +
   suitcase-fill bar, per-category packed counts with mini bars, actions
   (Pack this trip again = one-tap re-use with fresh dates next week, Save list
   as template, Delete with two-tap confirm), history for this trip.
8. **Settings / Profile** (`/settings`) — avatar (client-side resized), display
   name, email + sign-in method, password-reset email, demo-data controls
   (show/hide, clear demo data, clear history), help link, version from app.json,
   sign out. Signed-out/guest users see an account card routing to Welcome.
9. **Help** (`/help`) — six packing habits (pack the night before, roll not
   fold, essentials in hand luggage, liquids bag, photograph documents, lists
   are suggestions).
10. **States** — loading (bouncing dots, never a frozen button), empty (no trips,
    no templates, no history, trip not found), error (bad dates, missing
    destination, list build failure with retry wording).

## Transition / animation plan

- Route transitions: `slide_from_right` stack.
- Suitcase-fill bars: width springs to the new percentage on every check-off;
  the plane glyph rides the fill.
- Paper plane: on pull-to-refresh the plane translates across with a sine lift
  and a slight roll, looping until data returns; content settles with a spring
  and cards re-enter with a stagger.
- Buttons: spring press to ~0.95 with overshoot settle + expo-haptics light tap.
- Chips: pop to 1.12 and settle on select.
- Loading: bouncing dots (three dots, staggered timing).
- Glass: two-layer frosted surfaces only (outer view carries background + shadow,
  inner `overflow:hidden` view clips the BlurView) — a bare BlurView paints a hard
  white plate on Android.
- Primary buttons: teal gradient fill + glow shadow.
- No linear fades as the main motion language; springs everywhere.

## Responsive

Breakpoints: <600 compact (1 column, top segmented tabs), 600–840 medium
(wider content cap), 840–1280 wide two-pane (left rail; trip cards and pack
sections split into two columns), ≥1280 centred shell (max 1120). No
fixed-width containers; trip cards and pack sections wrap. Statically audited
at 360 / 390 / 430 / 600 / 840 / 1024 / 1440 for overflow/overlap (flex-wrap +
min-width guards on hero stats and trip cards).

## Self-scores (honest, vs CarCare)

| Screen | Quality | Distinctness vs CarCare |
|---|---|---|
| Trips home | 9/10 | 9/10 — typographic hero + countdown + suitcase fill + top tabs is nothing like the gauge dashboard |
| New trip | 9/10 | 9/10 — form-first generator with chips and stepper vs garage |
| Pack checklist | 9/10 | 9/10 — teal banner + category checklists + fill bar vs service timeline |
| Templates | 8/10 | 9/10 — no CarCare equivalent; template cards + inline apply form |
| Trip detail | 8/10 | 8/10 — per-category bars + re-use action vs car profile |
| Settings | 8/10 | 7/10 — shared accounts pattern; demo-trip controls and teal hero differ |
| Welcome | 8/10 | 8/10 — deep teal hero + suitcase mark vs asphalt garage gate |
| Help | 8/10 | 8/10 — packing habits vs road safety |
| **Overall** | **8.5/10** | **8.5/10** |

Weakest spot: Settings and Welcome reuse the proven accounts pattern, so their
distinctness is the lowest — the teal hero, the suitcase mark and the demo-trip
controls carry the difference there.
