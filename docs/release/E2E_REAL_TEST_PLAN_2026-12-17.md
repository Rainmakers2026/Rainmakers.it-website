# Rainmakers.it — real end-to-end test plan (one grouped approval)

Prepared 2026-12-17. **Nothing here has been executed.** It runs only after B2 (Supabase realign, Tobia) and after one
explicit approval of the block in §6. Read-only checks that need no approval: `npm run -s supabase:verify` (before/after
B2), `npm run -s preview:verify -- --all --commit <sha>`.

## 1. Preconditions (all checked by Claude before the first submission)

- [ ] `npm run -s supabase:verify` → PASS (files 1 and 2 applied, 0 rows).
- [ ] Preview serves the commit under test on both URLs (`preview:verify --all`).
- [ ] Preview switches confirmed by Charlotte (values are encrypted in Vercel, Claude cannot read them):
      `CRM_TEST_RECIPIENTS` = the 2 test inboxes below · `CRM_EMAIL_DRY_RUN` = off · `INTERNAL_NOTIFICATION_DRY_RUN` = off ·
      `CRM_SYNC_AIRTABLE_ENABLED` / `CRM_SYNC_BREVO_ENABLED` / `CRM_WELCOME_ENABLED` = as decided in §6 (option 1 or 2).
- [ ] Template 18 stays inactive (not part of this test): the Gocce confirmation uses the built-in HTML email.

## 2. Controlled recipients and synthetic data

- Requester addresses: **only** the 2 inboxes in `CRM_TEST_RECIPIENTS` (Charlotte names them; e.g. two team mailboxes or
  `+e2e` aliases). Any other address is stored but never emailed on the Preview (allowlist, `is_test = true`).
- Internal notifications: **info@rainmakers.it** (fixed recipient of the 5 triggers).
- Data: first name `E2E`, last name `TEST <n>`, organisation `RM E2E TEST <date>`, website `example.com`, message
  `E2E TEST — da eliminare`; PDF: a 1-page synthetic file. No real person, company or subscriber data.

## 3. Test matrix (Preview, `is_test = true`)

| # | Form / step | Writes | Emails expected | Pass criteria |
|---|---|---|---|---|
| 1 | Innova la tua azienda | 1 row `corporate_innovation_requests` | info@ notification (SMTP) · welcome (template 6) to test inbox if option 1 | 200, row `is_test=true`, statuses as option, page text matches the welcome setting |
| 2 | Accelera la tua startup + PDF | 1 row `startup_acceleration_requests` + 1 object `join-documents` | info@ (link to the document, no attachment) · welcome 7 (option 1) | as #1 + storage path set |
| 3 | Unisciti al Giveback | 1 row `giveback_requests` | info@ · welcome 8 (option 1) | as #1 |
| 4 | Lavora con noi + CV PDF | 1 row `job_applications` + 1 object | info@ · welcome 9 (option 1) | as #1 |
| 5 | #1 resubmitted (same idempotency key: double click) | none | none | `duplicate: true`, still 1 row |
| 6 | Request form with the Gocce box ticked | + 1 `newsletter_subscribers` PENDING | + Gocce confirmation (HTML) | success text + "newsletter email" line |
| 7 | Gocce IT (footer form) | 1 row PENDING | confirmation email IT · info@ Gocce notification | link → "Iscrizione confermata", row SUBSCRIBED |
| 8 | Gocce EN | 1 row | confirmation EN · info@ | as #7 in English |
| 9 | Gocce same address again | none | none | "already subscribed" / "pending_recent" message |
| 10 | Unsubscribe link from #7 | row UNSUBSCRIBED | none | confirmation page |
| 11 | Validation / honeypot / wrong origin | none | none | 422 / silent / 403 |
| 12 | Disabled endpoints: `/api/review`, `/api/lead`, `/api/community` | none | none | 404 |
| 13 | `GET /api/cron/crm-sync` with the Preview `CRON_SECRET` | sync of the test rows only (never `is_test=false` rows) | welcome retries (option 1) | 200; no Production row touched |
| 14 | `/api/notify/health` with Bearer | none | none | SMTP connected, no secret |

Production is **not** tested here (no Production deployment yet). After the approved Production deploy: one smoke
submission (#1) and one Gocce (#7) with a test inbox, then cleanup — part of the deploy approval.

## 4. Writes per option (decide in §6)

- **Option 1 — full pipeline (recommended, closest to the final setup):** Supabase rows, Airtable **staging** base
  `appvqTL4nbC6uzOQ6` staging tables (never the master `tblrIdWOLLeGADUuP`), Brevo contacts for the 2 test addresses in
  lists 9–12 and 6, welcome templates 5–9 to the test inboxes. Brevo account shared with Italian Rainforest: only the 2
  test contacts, only RM_* attributes, no Italian Rainforest list or template.
- **Option 2 — no shared integrations:** Preview `CRM_SYNC_BREVO_ENABLED=0`, `CRM_WELCOME_ENABLED=0` (Airtable staging
  optional) for the duration of the test; only Supabase + SMTP notifications + Gocce confirmation emails. Brevo lists
  untouched. Welcome / list sync tested later, at their activation.

Expected volume: ≈ 8–10 emails to info@, ≈ 4–9 to the 2 test inboxes (within the Brevo free plan's 300/day).

## 5. Cleanup (same session, after the evidence is collected)

1. Supabase (service key, REST, filtered by the exact ids collected **and** `is_test=true`): delete the test rows of the
   five tables; delete the 2–4 objects in `join-documents`. Check `npm run -s supabase:verify` → rows back to 0.
2. Airtable staging (option 1): delete the records whose `SUPABASE ID` is one of the collected ids (staging only).
3. Brevo (option 1): remove the 2 test contacts from lists 6, 9–12 (or delete the contacts if they exist only for the
   test). Transactional logs stay (cannot be deleted; harmless).
4. Test inboxes / info@: archive the test emails (manual).
5. Report: ids created and deleted, emails received, PASS/FAIL per row of §3.
Rollback if something goes wrong mid-test: stop, run cleanup 1–3 for what was created, report.

## 6. The single approval requested

> I authorise on the Rainmakers **Preview** only: the submissions of §3 with synthetic data, real emails to info@ and to
> the 2 inboxes in `CRM_TEST_RECIPIENTS`, writes to the shared Supabase project (`is_test = true` rows + storage
> objects), option **1** / **2** of §4, and the cleanup of §5 (deletions limited to the ids created by the test).
> No Production deployment, no DNS, no template 18, no Brevo plan change, no Italian Rainforest change.

Estimated time: 45 min (30 automated + ~15 for Charlotte to confirm the inboxes and look at the emails).
