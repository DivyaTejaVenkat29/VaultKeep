# Verification

Verified locally on 27 November 2026, using Node.js 22 and Next.js 15.5.29.

| Check                                         | Result                                                           |
| --------------------------------------------- | ---------------------------------------------------------------- |
| `npm run typecheck`                           | Passed                                                           |
| `npm run lint`                                | Passed                                                           |
| `npm test`                                    | 17 tests passed across 4 files                                   |
| `npm run test:e2e`                            | 6 tests passed across desktop Edge and mobile Chromium emulation |
| `npm run build`                               | Passed; all application routes compiled                          |
| `npm audit --omit=dev --audit-level=moderate` | Zero reported vulnerabilities                                    |
| Production HTTP smoke test                    | Passed with `DEMO_MODE=false` and an isolated SQLite database    |
| Dashboard and capture screenshots             | Inspected on desktop and mobile; no horizontal page overflow     |
| Claim packet                                  | All pages rendered with Poppler and visually inspected           |

Browser checks exercise demo authentication, search, service logging, plan toggling, PDF download, camera/file capture UI, a real image upload, offline extraction, verification, appliance creation, editing and deletion. Unit/integration tests also exercise month-end/leap-year math, expiry boundaries, transactional plan enforcement, private-file access, invalid upload rejection, inbound authentication/deduplication and reminder idempotency.

The production smoke test exercises credentials registration and login, authenticated CRUD, unauthorized access rejection, the PDF plan gate, disabled demo access and cron authentication. Run `scripts/production-smoke.mjs` only against an isolated test database; it creates a test account. Set `SMOKE_BASE_URL` to the running production test server's URL.

Live SMTP delivery, third-party mail/WhatsApp adapters, remote scheduler configuration and Docker execution were not exercised because no live credentials or deployment environment were supplied. They require the environment configuration described in the README. No public application deployment or live payment integration is claimed.

## Local OCR follow-up

Bill uploads now use bundled English Tesseract OCR when no OpenAI key is configured. Text-based PDFs and scanned PDFs are covered, and the review form exposes recovered text. Local PDF reading is limited to the first four pages. Unknown purchase fields and warranty terms are not invented.

Validation: 21 unit/integration tests passed; the six existing desktop/mobile browser workflows passed, and both new upload-to-form OCR tests passed after correcting a test selector. TypeScript, lint and the production dependency audit passed (zero reported vulnerabilities). A faded real receipt was also checked: it yielded partial text but no reliable purchase fields, so a clearer photo or manual entry remains necessary for that document.

The production build also passed after the OCR integration, with no module-loading warnings.

## Appliance-name autofill follow-up

Extraction now suggests a name from the recognized brand, category and model and fills missing support contacts from the built-in directory. Custom names and support overrides are preserved, and unknown extraction categories do not replace a known category. Suggested names respect the 120-character field limit.

Validation: all 34 unit/integration cases passed across the full run and focused rerun; all eight desktop/mobile browser workflows passed, including name autofill and preservation after repeated extraction. TypeScript and lint passed.

The production build passed with the autofill change.

## OpenAI-only cloud extraction

The application now supports OpenAI cloud extraction and local OCR. The previous cloud adapter, its configuration keys, review labels and adapter-specific tests were removed. Local environment files were checked without logging secret values. A live OpenAI request successfully read the LG bill's brand, purchase price and purchase date.

TypeScript, lint and all 24 remaining unit/integration tests passed.

All eight desktop/mobile browser tests and the production build also passed.
## Accuracy and claim-readiness verification (28 November 2026)

The application preserves unknown purchase dates, labels unconfirmed warranties as estimates, supports purchase-relative and sequential coverage starts, and distinguishes fans, stabilizers and refrigerators. Existing records retain their dates but require explicit verification after migration. Estimated/unverified coverage cannot generate warranty-expiry reminders.

Validation: 31 unit/integration tests passed across seven files; lint passed. Browser regression coverage includes evidence quotes, date/term verification, missing serial detection, sticker upload, six readiness checks and PDF download. The browser extraction fixture is deterministic, not a live accuracy measurement. Live OpenAI checks classified all three generated synthetic receipts correctly and returned source quotes and sequential coverage timing. Private household receipts were not batch-exported for this check.

Sample claim packets were rendered and visually checked. Five-household completion times, correction rates and unassisted retrieval remain unmeasured; see household-pilot.md. Automated tests are not household research.
`npm run build` passed on 28 November; TypeScript rechecked successfully on 1 December 2026. All ten browser scenarios passed across the full run and focused reruns after correcting upload-wait selectors (including hidden mobile attachment text). Desktop/mobile detail screenshots were inspected.
