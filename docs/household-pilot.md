# Five-household pilot: measurement plan

Status: not started. No participant outcomes have been collected or claimed.

Recruit five consenting households. Use aliases H01-H05 and their own accounts; do not publish receipt photos, addresses or serial numbers. Participation and feedback are voluntary. Record observed results only, and label assistance.

Give each participant these tasks on a phone:

1. Upload a receipt for one real appliance. Start the timer at Add appliance.
2. Review extracted fields against the original. Record each corrected field and whether a missing value stayed unknown.
3. Open Extraction evidence and compare its quotes to the document.
4. Upload a serial sticker if available. Record missing evidence honestly.
5. Verify the purchase date and actual warranty terms. For an extended warranty, choose the correct start rule.
6. Save, find the appliance again, and download a claim packet using an account entitled to export. Stop the timer after opening the PDF. Mark any help required.

| Household | Device       | Capture/save time (seconds) | Fields corrected / fields checked | Missing fields | PDF retrieved without help? | Help given   | Main feedback |
| --------- | ------------ | --------------------------- | --------------------------------- | -------------- | --------------------------- | ------------ | ------------- |
| H01       | Not measured | Not measured                | Not measured                      | Not measured   | Not tested                  | Not recorded | Not collected |
| H02       | Not measured | Not measured                | Not measured                      | Not measured   | Not tested                  | Not recorded | Not collected |
| H03       | Not measured | Not measured                | Not measured                      | Not measured   | Not tested                  | Not recorded | Not collected |
| H04       | Not measured | Not measured                | Not measured                      | Not measured   | Not tested                  | Not recorded | Not collected |
| H05       | Not measured | Not measured                | Not measured                      | Not measured   | Not tested                  | Not recorded | Not collected |

Report median completion time only after observing attempts; include unsuccessful attempts separately. Report unassisted packet retrieval as x of 5, with the exact denominator. Report correction rate as corrected fields / checked fields, excluding unreadable fields and reporting those separately. A five-household pilot is exploratory, not evidence of universal OCR accuracy or claim acceptance.

For a reminder demonstration, use a separate labelled demo appliance with a confirmed sample expiry in the next 30 days. Never alter a real purchase date to manufacture an alert. External email delivery requires configured SMTP and a scheduled authenticated cron request; console output is not email delivery.

## Demonstration sequence

Faded receipt -> extracted fields with source quotes -> missing serial checklist -> sticker upload -> verified purchase date and coverage timing -> labelled reminder -> claim packet. Explain that quotes are AI transcriptions requiring comparison and that preparation does not guarantee warranty acceptance.

## Codex development account

Codex implemented the TypeScript/Next.js workflows, SQLite schema and migrations, OCR/provider integration, PDF export and automated tests. Iterative checks exposed the missing appliance-name mapping, unreliable local OCR on a faded invoice, a product code mistaken for a serial number, and unverified warranty defaults. The builder supplied real documents, chose the product scope and must verify extracted facts, manufacturer terms and user-study observations. Keep the Git history and test logs as implementation evidence; do not describe automated tests as household feedback.
