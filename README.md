# Teacat Books — Front End

A digital library and e-book marketplace. Readers borrow numbered copies for 14 days or buy books with Solana, then read in the browser. Authors upload EPUBs, and admins approve every change.

**Live:** [teacat.elpis.cc](https://teacat.elpis.cc) · **API:** [Teacat-Books-BE](https://github.com/Elpis-alpha/Teacat-Books-BE)

## Stack

Next.js (App Router, Server Components), React, TypeScript, Redux Toolkit, Tailwind CSS v4, Radix UI and Motion. It is deployed to Cloudflare Workers with OpenNext.

## Features

- **Reader:** the first chapters are rendered on the server, so the page has content on first paint. Chapters load as you scroll up or down without the page jumping. The theme is read from a cookie on the server, so it never flashes the wrong one.
- **Library:** browse, borrow and return copies, and buy books through Helio pay links.
- **Author desk:** upload books and request changes.
- **Admin:** review tickets and author applications.

## Getting started

```bash
npm install
cp .env.example .env.local   # then adjust
npm run dev                  # http://localhost:3000
```

The site needs the API running (see the back-end repo).

| Script | Does |
|---|---|
| `npm run typecheck` | Type-checks with `tsc` |
| `npm run lint` | Runs ESLint |
| `npm run preview` | Builds for Cloudflare and previews locally |
| `npm run deploy` | Builds and deploys to Cloudflare Workers |
| `npm run shot -- /books` | Screenshots a page (`scripts/shot.mjs`) |

## Environment

Every variable is `NEXT_PUBLIC_*`, so its value is built into the client bundle. Set them before building, and never put a secret in one.

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_HOST` | `http://localhost:3000` | Canonical URLs, Open Graph, sitemap |
| `NEXT_PUBLIC_BACK_END` | `http://localhost:5000` | API base URL |
| `NEXT_PUBLIC_HELIO_HOST` | `https://app.dev.hel.io` | Helio pay pages; use `https://app.hel.io` in production |

In development, the UI components are shown at `/styleguide`.
