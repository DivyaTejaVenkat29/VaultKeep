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

Live OpenAI extraction, live SMTP delivery, third-party mail/WhatsApp adapters, remote scheduler configuration and Docker execution were not exercised because no live credentials or deployment environment were supplied. They require the environment configuration described in the README. No public application deployment or live payment integration is claimed.

## Local OCR follow-up

Bill uploads now use bundled English Tesseract OCR when no OpenAI key is configured. Text-based PDFs and scanned PDFs are covered, and the review form exposes recovered text. Local PDF reading is limited to the first four pages. Unknown purchase fields and warranty terms are not invented.

Validation: 21 unit/integration tests passed; the six existing desktop/mobile browser workflows passed, and both new upload-to-form OCR tests passed after correcting a test selector. TypeScript, lint and the production dependency audit passed (zero reported vulnerabilities). A faded real receipt was also checked: it yielded partial text but no reliable purchase fields, so a clearer photo or manual entry remains necessary for that document.

The production build also passed after the OCR integration, with no module-loading warnings.

## Gemini extraction follow-up

Gemini image/PDF extraction is available through server-only `GEMINI_API_KEY` configuration, with Gemini taking priority over OpenAI and local OCR. Tests cover multimodal payloads, schema validation, quota/authentication/model errors, incomplete output, network failures and inline payload limits. TypeScript and lint passed, all 31 unit/integration tests passed, and all eight desktop/mobile browser tests passed.

A live Gemini request using the user's locally configured key successfully extracted the brand, appliance category, model, retailer, purchase date and price from the previously unreadable bill. The prompt requires an explicit serial label or manufacturer sticker; the follow-up response correctly left the unlabeled invoice item code out of the serial-number field. Results still require user verification. API keys and extracted bill data remain ignored by Git.

The final Gemini production build passed, including the serial-label evidence rule.

## Appliance-name autofill follow-up

Extraction now suggests a name from the recognized brand, category and model and fills missing support contacts from the built-in directory. Custom names and support overrides are preserved, and unknown extraction categories do not replace a known category. Suggested names respect the 120-character field limit.

Validation: all 34 unit/integration cases passed across the full run and focused rerun; all eight desktop/mobile browser workflows passed, including name autofill and preservation after repeated extraction. TypeScript and lint passed.

The production build passed with the autofill change.
