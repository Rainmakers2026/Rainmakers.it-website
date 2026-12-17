# Rainmakers.it — real end-to-end test plan (one grouped approval)

Prepared 2026-12-17. **Nothing here has been executed.** It runs only after B2 (Supabase realign, Tobia) and after one
explicit approval of the block in §6. Read-only checks that need no approval: `npm run -s supabase:verify` (before/after
B2), `npm run -s preview:verify -- --all --commit <sha>`.

## 1. Preconditions (all checked by Claude before the first submission)

- [ ] `npm run -s supabase:verify` → PASS (files 1 and 2 applied, 0 rows).
- [ ] Preview serves the commit under test on both URLs (`preview:verify --all`).
- [ ] Preview switches, read at runtime from `GET /api/diagnostics/pipeline` (Preview only; Vercel "sensitive" values
      cannot be read back). **State on 2026-12-17 (commit 7b590c0):** `crmEmailDryRun: true`,
      `internalNotificationDryRun: true` (no real email leaves the Preview today), `testRecipients: 1` (domain
      nuvolab.com), sync airtable / brevo / welcome / RM attributes all `true`, `doiTemplate: on` (template 18 set but
      inactive in Brevo).
- [ ] Changes needed before the run (part of the §6 approval; Preview only, values written by Claude via the CLI):
      `CRM_EMAIL_DRY_RUN=0`, `INTERNAL_NOTIFICATION_DRY_RUN=0`, `CRM_TEST_RECIPIENTS=<the 2 confirmed addresses>`,
      `BREVO_DOI_TEMPLATE_ID` removed for the test (forces the HTML confirmation; template 18 stays inactive and unused);
      redeploy the Preview; diagnostics must then show `false / false`, `count: 2`, the 2 expected domains.
- [ ] After the test: `CRM_EMAIL_DRY_RUN=1`, `INTERNAL_NOTIFICATION_DRY_RUN=1`, `BREVO_DOI_TEMPLATE_ID=18` restored,
      `CRM_TEST_RECIPIENTS` back to its current value (or kept, as decided), redeploy, diagnostics checked.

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

## 6. The single approval requested — option 1 chosen (2026-12-17)

Charlotte chose **option 1** (full pipeline, Brevo included). To be confirmed before any real email:

1. **Test inbox A:** `______________________` (requester of tests 1–4, 6, 13)
2. **Test inbox B:** `______________________` (Gocce tests 7–10)
   Both must be mailboxes Charlotte controls; today the Preview allowlist holds 1 address (domain nuvolab.com) — say
   whether it is one of the two.

External effects of the run (option 1):
- **Supabase** (shared project `wxdocfsqonmhkmhokfhf`): ≈ 8 rows `is_test = true` in the 5 tables + 2 PDF objects in
  `join-documents` — never a Production row (each environment only processes its own rows).
- **Airtable staging base** `appvqTL4nbC6uzOQ6`: ≈ 6 records in the staging tables, marked `[TEST PREVIEW]` — never the
  master `tblrIdWOLLeGADUuP`.
- **Brevo** (account shared with Italian Rainforest): inboxes A and B created/updated as contacts with FIRSTNAME,
  LASTNAME and `RM_*` attributes only, added to lists 9–12 (A) and 6 (B); list 7, templates 2/10/11 and Italian
  Rainforest webhooks untouched; ≈ 12–15 transactional emails out of the 300/day free quota.
- **Emails:** ≈ 6 internal notifications to info@rainmakers.it; to A: 4 welcome emails (templates 6–9) + 1 Gocce
  confirmation; to B: 2 Gocce confirmations (IT, EN) + 1 welcome (template 5). Nobody else can receive anything
  (Preview allowlist).
- **Vercel Preview variables:** the 4 changes of §1, restored after the run.

Cleanup (same session): §5 steps 1–4 — Supabase rows and objects by exact id + `is_test = true`, Airtable staging
records by `SUPABASE ID`, inboxes A and B removed from lists 6/9–12 (contacts deleted if they did not exist before the
test), Preview variables restored; report with every id created and deleted.

Text to approve (copy, fill in, send):

> Autorizzo sulla sola **Preview** Rainmakers il test E2E reale, opzione 1: indirizzi di test A = `…`, B = `…`;
> modifica temporanea delle variabili Preview del §1 (simulazioni off, allowlist = A e B, template DOI non usato) e
> loro ripristino; invii reali a info@rainmakers.it, A e B; scritture Supabase (`is_test`), Airtable staging, contatti
> Brevo A e B nelle liste 6 e 9–12; pulizia del §5. Nessun deploy Production, DNS, template 18, piano Brevo o modifica
> a Italian Rainforest.

Estimated time: ≈ 50 min (variables + redeploy 10, run 25, cleanup + report 15) after B2.
