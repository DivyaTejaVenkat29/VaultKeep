# VaultKeep

**A little care, kept safe.** A mobile-first warranty, invoice, appliance and serial-number vault built with Next.js 15 App Router, TypeScript, Auth.js/NextAuth, Drizzle and SQLite.

![VaultKeep dashboard with appliance cards and layered warranty summaries](docs/dashboard.png)

## Start in one command

Requires **Node.js 22.12+** and npm. No database server, Docker, cloud account or AI key is needed locally.

```sh
npm install && npm run dev
```

Open **http://localhost:3001**, then choose **Explore the demo vault**. Port 3001 avoids the existing Stock-forecast application. Startup generates a private local auth secret, applies versioned SQL migrations, and seeds six demo appliances once. Repeated starts preserve your data. Files live in `data/uploads`; the database is `data/vaultkeep.db`. Neither is committed.

The demo starts on Free. Open **Settings → Toggle Demo Pro Plan** to evaluate sharing, PDF exports and forwarding. Real account registration uses a password of at least 12 characters. Email sign-in links are single-use, expire after 15 minutes, and require an explicit confirmation click. Without SMTP in development the link is printed in the server terminal.

Your final SQLite/Drizzle instruction supersedes the earlier PostgreSQL/Prisma requirement. Accordingly, schema, migrations and seed code live in `src/db` and `drizzle`; no Prisma client or external database is required.

## What works

- Household-scoped accounts, credentials sign-in, magic links and demo access.
- Six seeded appliances: Daikin AC, LG washing machine, Kent purifier, Sony TV, Bosch dishwasher and Apple laptop. Relative seed dates place the AC expiry 18 days ahead. Generated illustration, sample invoice and sample serial-label assets are explicitly marked as demo documents.
- Dashboard value grouped by currency, component coverage totals, room/status filters, name/brand/model/serial search, list/grid views and clipboard controls.
- Three capture slots with file selection, drag/drop and mobile camera capture. Images are normalized, size-limited and stripped of EXIF metadata. Uploaded documents are served through authenticated household checks.
- OpenAI structured image/PDF extraction, local English OCR, confidence and uncertainty messages, and a mandatory verification checkbox. Without an OpenAI API key, bundled Tesseract reads photos; PDFs use their text layer or scanned-page OCR (first four pages). Recovered text is available for review. Faded or blurry receipts may need a closer photo or manual correction; unknown fields stay empty and warranty terms are never inferred locally. No OCR language download or cloud service is required.
- Appliance creation, editing, deletion, layered warranties, month-end-safe date arithmetic, support contacts, document zoom and copy-ready claim details.
- Repair, installation, routine service and AMC history with receipt upload, costs and next-service dates.
- Pro PDF claim packets containing metadata, coverage, service history, original invoice pages and serial-label images. PDF invoices retain their pages in the packet.
- Owner-managed household invitations and switching between memberships. Free is limited to 12 appliances and a single-person household; the owning household's plan determines shared features. A shared Pro household cannot be downgraded through the demo switch.
- Authenticated inbound ingestion for normalized JSON, Postmark-style JSON and SendGrid/Mailgun-style multipart uploads. Message IDs are idempotent; all resulting appliances need review.
- Cron-compatible, idempotent in-app warranty/service reminders and SMTP/webhook delivery with retryable outbox records.
- Installable PWA with manifest, icons and an offline landing page. Sensitive pages and documents are deliberately never cached offline.

## Architecture

```mermaid
flowchart LR
  UI[Responsive Next.js pages] --> AUTH[NextAuth session]
  UI --> API[Route handlers + server actions]
  AUTH --> SCOPE[Household membership checks]
  API --> SCOPE
  SCOPE --> DB[(SQLite WAL / Drizzle)]
  API --> FILES[Private local uploads]
  API --> AI[OpenAI structured extraction]
  AI --> REVIEW[Review and verify]
  API --> PDF[pdf-lib + sharp claim packet]
  INBOUND[Mail or WhatsApp adapter] --> API
  CRON[External cron scheduler] --> ALERT[Reminder collector + outbox]
  ALERT --> DB
  ALERT --> SMTP[SMTP / notification webhook]
```

```mermaid
erDiagram
  USER ||--o{ HOUSEHOLD_MEMBER : joins
  USER ||--o{ HOUSEHOLD : owns
  HOUSEHOLD ||--o{ HOUSEHOLD_MEMBER : contains
  HOUSEHOLD ||--o{ APPLIANCE : protects
  HOUSEHOLD ||--o{ UPLOAD : stores
  APPLIANCE ||--o{ WARRANTY_COVERAGE : covers
  APPLIANCE ||--o{ SERVICE_LOG : records
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ INBOUND_INGESTION : forwards
```

`src/app` contains pages, server actions and API handlers; `src/components` holds the UI; `src/lib` holds authorization, validation, extraction, PDF, reminders and storage. `src/data/brands.json` is the editable India support directory. Sources and verification notes are in `docs/brand-directory.md`. Tests cover real SQLite transactions, PDF generation, validation and browser workflows.

## Environment

Local startup creates `.env.local` if needed. Use `.env.example` as a reference; do not commit secrets. Next.js and setup both load `.env.local` before `.env`.

| Variable                   | Purpose                                                                      |
| -------------------------- | ---------------------------------------------------------------------------- |
| `DATABASE_PATH`            | SQLite path; default `./data/vaultkeep.db`                                   |
| `UPLOAD_DIR`               | Private files; default `./data/uploads`                                      |
| `NEXTAUTH_URL`             | Canonical application URL; local `http://localhost:3001`                     |
| `NEXTAUTH_SECRET`          | Required in production; generate at least 32 random bytes                    |
| `DEMO_MODE`                | Default on in development, off in production; `true` explicitly enables demo |
| `OPENAI_API_KEY`           | Optional; absent uses local English OCR and conservative field parsing       |
| `OPENAI_MODEL`             | Defaults to `gpt-4o-mini`; must support images, PDF inputs and JSON schema   |
| `SMTP_URL`                 | Nodemailer connection URI; required for real email delivery                  |
| `EMAIL_FROM`               | Verified sender address                                                      |
| `CRON_SECRET`              | Bearer secret for reminder endpoint                                          |
| `INGEST_SECRET`            | Bearer secret for inbound endpoint                                           |
| `NOTIFICATION_WEBHOOK_URL` | Optional HTTPS delivery destination, configured by administrator             |

Generate secrets:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Commands

```sh
npm run dev          # migrate + seed local demo + development server
npm run db:setup     # apply migrations; seed if demo is enabled
npm run db:generate  # generate migration after schema edits
npm run typecheck    # tsc --noEmit
npm run lint
npm test            # Vitest unit/integration tests, isolated in-memory SQLite
npm run test:e2e    # desktop + mobile Playwright flows
npm run build       # production compilation and framework checks
npm start           # production migrations + server, no demo unless explicitly enabled
npm run format      # consistent source formatting
```

Browser tests use installed Edge on Windows. Set `PLAYWRIGHT_CHROMIUM=true` and run `npx playwright install chromium` to use bundled Chromium elsewhere. They start and stop a dev server if none is running. Do not run the dev server and production build against the same `.next` directory simultaneously. Browser tests use a separate SQLite file so testing cannot alter your vault.

## Inbound forwarding

A displayed `vault+TOKEN@inbound.vaultkeep.app` alias is an identifier, **not a provisioned mailbox**. Configure a receiving domain in your mail provider and have a trusted adapter call this route with the bearer secret. Authenticate the provider signature in that adapter; this endpoint's credential is intended for server-to-server calls. A WhatsApp adapter must authenticate Meta's signature, download authorized media and send it as base64 attachments; arbitrary remote media URLs are never fetched by VaultKeep.

```sh
curl -X POST http://localhost:3001/api/webhooks/ingest \
  -H "Authorization: Bearer $INGEST_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"MessageID":"invoice-unique-001","To":"vault+YOUR_TOKEN@inbound.vaultkeep.app","provider":"postmark","TextBody":"brand: LG\nmodelNumber: FHM1408\nserialNumber: LG-12345\npurchaseDate: 2026-11-20\npurchasePrice: 36990","Attachments":[]}'
```

Postmark attachments use `Name`, `Content` (base64) and `ContentType`. Normalized `attachments` accepts that same shape. Multipart accepts `to`/`recipient`, `message-id`/`id`, `text`/`body-plain` and up to three file fields. Slot order is invoice, serial sticker, appliance photo. Missing purchase dates use ingestion day and missing prices use zero **only in pending review records**; these are visibly disclosed and excluded from protection summaries and warranty alerts until verified.

## Reminders

Run daily using a system cron job, a private scheduler, or your hosting scheduler:

```sh
curl --fail -X POST https://your-domain.example/api/cron/warranty-alerts \
  -H "Authorization: Bearer $CRON_SECRET"
```

The collector updates coverage status and creates one notification per recipient, component and expiry date inside a transaction. Run it repeatedly without duplicate in-app alerts. A next-service date produces a separate service reminder. UTC date-only semantics apply; coverage is valid through the recorded expiry day, and the final 30 calendar days trigger the warning.

The outbox retries failures on later runs. External delivery is at-least-once: an SMTP success followed by a webhook failure may resend email. Only run one dispatcher concurrently. Webhooks receive an `Idempotency-Key` header. Configure SMTP and the scheduler for real alerts; the application does not silently provision either. Development mail uses a console fallback.

## Production deployment and persistence

Deploy as a **single Node.js instance with a persistent local disk**. SQLite WAL supports concurrent requests on that instance; ephemeral/serverless disk and multiple independent replicas are unsupported. Do not deploy this server to static-only hosting or Cloudflare Workers without replacing the storage driver. Docker is optional:

```sh
# Set NEXTAUTH_SECRET, NEXTAUTH_URL and other desired variables in the environment.
docker compose up --build -d
```

The named Docker volume persists both database and files. Run behind an HTTPS reverse proxy with request-body limits (30 MB for ingestion, 11 MB per ordinary upload), request timeouts and IP-based throttling. The app also validates fields, limits attachment sizes, checks same-origin mutations and applies per-account rate limits. Only expose cron/ingestion secrets to trusted services.

Keep `DEMO_MODE=false` on a real deployment. The public demo account intentionally gives every demo visitor access to the same sample household. Do not place private receipts there. Set `NEXTAUTH_SECRET`, `SMTP_URL`, `NEXTAUTH_URL` and the job secrets before deploying. Production startup refuses a missing auth secret. Live billing is not implemented because evaluation uses the requested demo toggle; no fake checkout or payment collection is present. Real plan provisioning is an operator-controlled database change.

Back up SQLite with its online backup API plus `data/uploads`. Take a consistent snapshot or pause writes while copying both. Test restoring to a separate directory. Files are protected by access checks, not application-level encryption at rest; use encrypted disks and encrypted backups on the host. Deleted appliance metadata cascades to coverage/service records; unreferenced uploaded files remain for operator-managed retention and should be cleaned according to your policy.

## Verification and limits

Unit/integration tests cover leap years, month-end clamping, expiry boundaries, deterministic extraction, validation, household isolation, idempotent reminders, free-tier transactions, and actual multi-page PDF generation plus authentication/plan enforcement. Playwright covers desktop and mobile demo navigation, search, service logging, demo plan switches, claim-packet downloads, and horizontal overflow.

Real OpenAI calls, live SMTP, external provider signatures, deployed cron infrastructure and Docker execution need the corresponding credentials/services. Warranty estimates are not legal proof of coverage. Always verify terms with the manufacturer. PDF metadata uses the standard PDF Helvetica character set; original document images/pages preserve their original text. Support contacts are sourced from official India channels where confirmed and remain editable.

Repository: https://github.com/DivyaTejaVenkat29/VaultKeep

### OpenAI bill extraction

Set `OPENAI_API_KEY` in `.env` or `.env.local` and restart `npm run dev`. `OPENAI_MODEL` defaults to `gpt-4o-mini`. `.env.local` takes precedence over `.env`. Keep keys server-side and never use a `NEXT_PUBLIC_` variable for them. Extraction sends the selected invoice and sticker to OpenAI when configured, otherwise it uses local OCR. Review the returned fields before saving.

Extraction also suggests an appliance name from the recognized brand, category and model, and fills available support contacts from the built-in brand directory. Existing names and support overrides are preserved. Unknown room locations, serial digits and warranty terms still require manual verification.

### Accuracy and claim preparation

Unknown purchase dates remain blank in capture and inbound forwarding. Purchase dates require explicit verification. Default 12-month coverage is an estimate; each component's duration and start rule must be confirmed before it contributes to active protection totals or expiry alerts. Coverage can start at purchase, after a specified standard term, on a custom date, or remain unstated. Future-start coverage is marked Upcoming. Previously stored dates and terms are retained but migrated to unverified; previously different start dates remain custom dates. Review these against original documents before confirming them.

OpenAI extraction returns source-document quotes, document indexes and page numbers when available. The evidence view links to authenticated original attachments. Quotes are AI transcriptions, not verified proof or pixel-level highlights. Historical records without evidence can be re-extracted. Fan and voltage-stabilizer categories prevent appliances from inheriting the category of equipment they support.

The claim-readiness checklist identifies missing invoice, model, purchase-date verification, serial, sticker and verified warranty terms. Each missing item opens the editor; claim packets include the preparation checklist and estimate labels. Readiness is a preparation check, not a guarantee of coverage or acceptance.

See [the five-household pilot worksheet](docs/household-pilot.md) for the demonstration sequence, measurement definitions and Codex development account. No real-household outcomes have been collected. Optional `npx tsx scripts/check-accuracy.ts` sends only generated synthetic receipts to OpenAI and consumes API quota; normal tests do not make paid calls.
