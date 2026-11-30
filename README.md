# PackPal — Never forget a thing.

PackPal is a trip packing-list generator. Tell it where you are going, when,
what kind of trip it is and how many are travelling, and it builds a
categorized packing list — Essentials, Clothes, Toiletries, Tech, Documents,
Extras — with a quantity and a one-line reason for every item. Check things
off as they go into the case, watch the suitcase fill up, save lists as
reusable templates, and re-use a past trip in one tap.

The point is quieter travel: fewer forgotten chargers, fewer last-minute
panic buys at the airport, fewer 2 AM "did I pack the passport?" moments.

## Who it helps

Anyone who has ever arrived somewhere and realized the one thing they needed
is still at home — and anyone who packs the same kind of trip twice and does
not want to rebuild the list from scratch.

## Features

- **AI packing lists** — destination, dates, trip type (beach / business /
  city / mountain / family), travelers and weather vibe in; a full categorized
  list out, with quantities and a "why" on every item. Live when the server
  is connected, honest DEMO from the on-device generator when it is not.
- **Pack checklist** — category sections, big tap targets, quantity pills,
  add your own item, delete anything that does not fit you, and a
  suitcase-fill progress bar that grows as you check things off.
- **Templates** — save any trip's list as a template and apply it to a new
  destination in one tap. Seeded with a beach weekend and a business 3 day.
- **Trips history** — every trip with its progress, one-tap re-use (same
  destination, fresh dates next week, everything unpacked), and a
  clear-history control in Settings.
- **Accounts** — Welcome gate (Continue with Google, Create account,
  Log in with Forgot password, Continue without an account as a guest for
  this visit only), profile editor, per-user data under `users/{uid}`.
- **Demo mode, honestly labelled** — seeded demo trips (Goa beach weekend,
  New York business trip) and demo templates, clearly labelled DEMO and
  clearable from Settings, plus an on-device demo list generator when the
  live service is not connected. DEMO badges everywhere it applies.

## Live web app

Live link coming soon (Vercel deploy is a publish step).

## Design

Figma file: https://www.figma.com/design/WbupxdP4kGiK3x0lRXhEeE — "PackPal — Daily App" (file created; canvas population blocked by the Figma MCP Starter-plan tool-call limit, so DESIGN.md is the source of truth)

Travel-desk identity: warm sand paper `#F5EFE4`, deep teal `#0F766E`, sun
coral `#F97316` as a small highlight. Zilla Slab display type, top segmented
tabs (Trips / Templates / Settings) with a slim left rail on wide screens,
paper-plane pull-to-refresh, two-layer frosted glass, spring physics
throughout. See [DESIGN.md](./DESIGN.md).

## Tech stack

- React Native + Expo SDK 58 + TypeScript (one codebase: Android, iOS, web)
- Python backend (`api/pack.py`, Vercel serverless): POST /api/pack
- Firebase Auth + Firestore (not wired yet — see below)
- react-native-reanimated, expo-blur, expo-haptics, expo-linear-gradient

## How to run

```bash
npm install
npx expo start        # dev server (Android / iOS / web)
npm run web           # web only
npx expo export --platform web   # static web build into dist/
```

Backend (optional — the app works in demo mode without it):

```bash
# the Python endpoint lives in api/pack.py and deploys with the app on Vercel
# the app calls the same-origin /api/pack on web, or EXPO_PUBLIC_API_URL on native
```

## Firebase (publish step)

No Firebase project exists yet. To wire accounts: create the project in the
Firebase Console, enable Email/Password + Google sign-in (email-link OFF),
create Firestore with the repo's owner-only `firestore.rules`, paste the real
web config into `lib/firebase.ts` and `lib/firebase.native.ts` (replacing the
TODO-PACKPAL placeholders), then set `firebaseConfigured=true` in
`lib/config.ts`.

## License

MIT License — Copyright (c) 2026 Aryanmouli Cherupalli. See [LICENSE](./LICENSE).

© 2026 Aryanmouli Cherupalli
