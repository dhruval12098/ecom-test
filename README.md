# Tulsi shop

The website for customers (Next.js). All data comes from the backend; the browser never works out a price itself.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000, needs the backend
npm run typecheck && npm run lint && npm test
npm run test:browser   # builds the shop and clicks through it against a practice shop (needs ../Backend)
npm run test:browser -- --no-build order     # only files with "order" in the name, with the last build
```

## Where things are

| Folder | What |
|---|---|
| `app` | One folder per page. Pages are built on the server and refreshed every minute. |
| `components` | Parts of pages, grouped by subject. |
| `lib` | Rules without a screen: `quote` (price overview), `checkout`, `cart`, `orders`, `consent`. |
| `lib/api` | Every call to the backend. |
| `proxy.ts` | Sends visitors to the maintenance page when the admin switches it on. |
| `next.config.ts` | Security headers. A new outside script, picture or map has to be allowed here. |

## Release

Push to `main`. The GitHub check `verify` runs, and Vercel puts the version live only when it passes. If the backend changes too, release that first.
