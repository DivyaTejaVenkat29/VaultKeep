# VaultKeep development

This is an independent Next.js 15.5 application, nested inside another workspace. Run commands from this directory. Do not edit the parent application's files or use its dependencies/configuration.

- SQLite and Drizzle are the default database stack. Keep migrations committed; never commit `data/`, `.env.local` or uploaded documents.
- Read installed framework guides in `node_modules/next/dist/docs/` when available. Next 15.5 does not ship that directory; consult the installed package types and version-appropriate official Next.js documentation instead of assuming the parent project's newer APIs apply.
- Every private file/record route must enforce authenticated household membership. Keep plan checks on the server.
- Offline extraction must not pretend it performed OCR or invent serial digits.
- Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`, and `npm run build` before delivery. Browser tests use isolated data on port 3101 and `.next-e2e`; local development uses port 3001.
- Retain the explicit warranty-estimate disclaimer and sample-document labels.
