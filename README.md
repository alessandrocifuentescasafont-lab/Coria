# Coria

Ocean-themed media tracking + community platform. Next.js 14 (App Router) + TypeScript + Tailwind CSS, backed by Supabase.

## Status

Supabase Auth is used for sign-in and account creation. Profiles are stored in `profiles`,
and each account’s reviews, circles, friends, collections, posts, and lifetime totals are
persisted in the row-level-security protected `user_workspaces` table. The initial schema
is in `supabase/migrations/20261203000000_initial_schema.sql`.

## Getting started

```bash
npm install
cp .env.local.example .env.local   # fill in your Supabase project values
npm run dev
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Supabase
Project Settings → API. Use the publishable/anon key only; never expose a service role key
to browser code. Apply `supabase/migrations/20261203000000_initial_schema.sql` through
Supabase migrations to create the tables and row-level security policies. Restart `npm run dev`
after changing `.env.local`.

Visit `http://localhost:3000` to open the app.

## GitHub

The project remote is `https://github.com/alessandrocifuentescasafont-lab/Coria`.
After making a local commit, push the branch with `git push -u origin HEAD`.

## Project structure

```
coria/
├── app/
│   ├── layout.tsx        # Root layout — fonts, metadata, OceanBackground
│   ├── page.tsx           # Temporary setup-check page (replace with real landing)
│   └── globals.css        # Tailwind base + CSS custom properties (design tokens)
├── components/
│   └── ocean/
│       ├── OceanBackground.tsx
│       └── WaveDivider.tsx
├── lib/
│   └── fonts.ts            # next/font definitions: Fraunces / Sora / JetBrains Mono
├── tailwind.config.ts      # Full color palette + animation keyframes
├── next.config.mjs
├── tsconfig.json
└── .env.local.example
```

`lib/supabase/` contains the browser and server clients. Authentication is handled in
the browser so a server middleware failure cannot block the app shell.

## Design tokens

Defined in two places kept in sync:
- `tailwind.config.ts` → `theme.extend.colors` (use as Tailwind classes: `bg-abyss`, `text-coral`, `border-glass-border`, etc.)
- `app/globals.css` → `:root` CSS custom properties (`var(--coria-coral)`, etc.) for raw CSS/SVG contexts, like gradient stops, that can't take a Tailwind class.

| Token | Hex | Use |
|---|---|---|
| `abyss` | `#071422` | Page background |
| `trench` | `#0F2A40` | Panel/card base tone |
| `seafoam` | `#6FBFA3` | Primary accent — nav, links, progress |
| `coral` | `#FF7A63` | Secondary accent — CTAs, ratings, pearls |
| `sand` | `#E9DFC7` | Neutral text/borders |
| `pearl` | `#F6F1E7` | Primary text color |

## Fonts

Three roles, loaded locally with `next/font/local` in `lib/fonts.ts` so production builds
do not depend on a Google Fonts request:
- **Fraunces** (`font-display`) — headings, titles
- **Sora** (`font-body`) — UI text, the default body font
- **JetBrains Mono** (`font-mono`) — stats, pearl counts, progress numbers
