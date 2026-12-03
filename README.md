## Teacat Books (front-end)

Next.js 15 (App Router), React 19, Tailwind CSS v4.

```bash
npm install
cp .env.example .env.local   # then adjust
npm run dev                  # http://localhost:3000
npx tsc --noEmit             # type-check
npm run shot -- /books       # screenshot a page (scripts/shot.mjs)
```

### Environment

All variables are `NEXT_PUBLIC_*`, so they are inlined at build time: set them
before `next build`, and never put a secret in one. See `.env.example`.

| Variable | Default | Used for |
|---|---|---|
| `NEXT_PUBLIC_HOST` | `http://localhost:3000` | Canonical URLs, Open Graph, sitemap (`source/config.ts`) |
| `NEXT_PUBLIC_BACK_END` | `http://localhost:5000` | The API (`source/config.ts`) |
| `NEXT_PUBLIC_HELIO_HOST` | `https://app.dev.hel.io` | Helio pay pages for buying (`source/components/books/book/utils.ts`) and the wallet settings link on the desk (`source/components/desk/b/helpers.tsx`). Set `https://app.hel.io` in production. |

The UI library and its usage notes: `docs/upgrade/ui-library.md`; live at
`/styleguide` in development.
