# Ledger — a Splitwise-style expense splitter

A minimal, deployable clone of Splitwise: groups, expenses (equal/exact/percent
splits), running balances, and simplified "settle up" suggestions.

Built with **Next.js (App Router)**, **Prisma**, and **SQLite** for local dev
(swap to Postgres in one line for production — see below).

## Run it locally

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

Open http://localhost:3000, type a name to "log in" (no password — see
Auth note below), and create a group.

## How it's organized

- `app/page.js` — login + your groups list
- `app/g/[groupId]/page.js` — a group's activity feed, balances, and settle-up
- `app/api/**` — REST-ish API routes (users, groups, expenses, settlements)
- `prisma/schema.prisma` — data model (User, Group, GroupMember, Expense, Split, Settlement)
- `lib/balances.js` — balance calculation + debt-simplification (the algorithm
  that turns a tangle of IOUs into the minimum number of payments)
- `components/ui.js` — shared visual components (Avatar, Sheet, etc.)

## Deploying for real

1. **Database**: create a free Postgres instance (e.g. on
   [Supabase](https://supabase.com) or [Neon](https://neon.tech)). Set
   `DATABASE_URL` in your environment to the connection string, and change
   `provider = "sqlite"` to `provider = "postgresql"` in `prisma/schema.prisma`.
   Then run `npx prisma migrate deploy`.
2. **Hosting**: push this repo to GitHub and import it into
   [Vercel](https://vercel.com/new) — it detects Next.js automatically. Add
   `DATABASE_URL` as an environment variable in the Vercel project settings.
3. **Auth (recommended before sharing widely)**: right now "login" is just a
   name typed into a box, stored in `localStorage` — anyone can claim to be
   anyone. For real use, swap `lib/session.js` and the `/api/users` route for
   something like [NextAuth.js](https://authjs.dev) (magic-link email or
   Google sign-in are both quick to wire up).

## What's not built yet

- Editing/deleting expenses after creation
- Expense categories, receipts/attachments, multi-currency
- Push/email notifications when someone adds an expense
- Real auth (see above)

These are all reasonable next additions on top of the current data model.
