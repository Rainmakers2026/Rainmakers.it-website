# Rainmakers.it — CRM implementation status (checkpoint)

Persistent checkpoint of the CRM work: read this first after a context reset. Architecture and IDs:
`docs/crm/RAINMAKERS_CRM_INTEGRATIONS_AND_AUTOMATIONS.md`. Never write secret values here.

_Last update: 2026-12-08_

## Phase log

| # | Phase | State | Notes |
|---|---|---|---|
| 1 | Audit | done | Git: local `preview/rainmakers` 3 commits ahead of origin (push needs the user's Git credentials). Supabase: the 5 tables still lack the tracking columns. Vercel: deployments target `rainmakers3/rainmakers.it`; Preview crons are not run by Vercel. |
| 2 | Credentials and Preview isolation | done | `AIRTABLE_SYNC_PAT` rotated 2026-12-22 (new token "Rainmakers sito – sync staging (22-12-2026)", base IRF only, scopes data.records:read/write + schema.bases:read; old "Rainmakers Website Integration" revoked by Charlotte). `.env.local` is git-ignored. Preview: `is_test` rows, emails only to `CRM_TEST_RECIPIENTS`, `CRM_EMAIL_DRY_RUN=1`, `INTERNAL_NOTIFICATION_DRY_RUN=1`. |
| 3 | Website → Supabase | code done, blocked live | Needs `supabase/realign/2026-12-01_crm_tracking_columns.sql` applied (blocked twice by the permission system: the user runs it in the SQL editor). Until then the forms answer 500 and store nothing. |
| 4 | 5 SMTP triggers | done (simulated) | `lib/notify`. SMTP connect/STARTTLS/auth verified from local and from Vercel Preview. Real test sends wait for the user's approval and a verified sender `info@rainmakers.it`. |
| 5 | Supabase → Airtable | done in code; live-tested with synthetic records (then deleted) | Field mapping on the real field names; upsert on SUPABASE ID; review/master fields never written. |
| 6 | Supabase → Brevo | done in code; list 9 live-tested | Writes FIRSTNAME/LASTNAME only. `SUPABASE_ID` / `SOURCE_FORM` attributes exist in the shared account (probably Italian Rainforest): never written. Rainmakers-specific `RM_*` attributes ready behind `BREVO_RM_ATTRIBUTES=1`, to be created in Brevo after approval. |
| 7 | Welcome emails | done in code (transactional API, one mechanism) | Templates 5–9 active, sender `info@rainmakers.it` / "Il team di Rainmakers" (2026-12-08). Double opt-in: template 18 via `BREVO_DOI_TEMPLATE_ID=18` (2026-12-08, local). Native Brevo automations on lists 6/9–12 must stay off (not listable via API: check the dashboard). |
| 8 | Gocce di Innovazione | done in code | Double opt-in, signed links, list-only removal, webhook endpoint ready (not registered in Brevo). Brevo global blocklist limitation documented. |
| 9 | KPI | done, live | Airtable master → 783 / 527, shared cache 6 h, manual refresh verified on Preview. |
| 10 | Google Docs → NEWS + Brevo | code done, blocked live | Drive folder "SITO RAINMAKERS" not visible to the account tecnico di lettura (0 results). Workflow: `scripts/editorial/gdi-issue.ts`. |
| 11 | Cloud reliability | done in code | Immediate processing after each request + `/api/cron/crm-sync` (daily Vercel cron in Production). Preview has no scheduler: proposal = Supabase pg_cron + pg_net (needs approval). |
| 12 | E2E | partial | Local suites green; Preview: pages, KPI, cron auth, webhook auth, SMTP health, triggers (simulated) verified. Full CRM E2E waits for step 3. |
| 14 | Flow C: approval → master → 24 h cleanup | done in code; real read-only dry-run | `lib/pipeline/master.ts`, `/api/cron/crm-master`, 9 tests. Transfer OFF, cleanup dry-run by default. Needs `2026-12-02_crm_master_transfer.sql`; real test needs an isolated Airtable table (or approval for one synthetic master record). |
| 15 | Preview scheduler | SQL ready, blocked | `2026-12-02_preview_scheduler.sql` (pg_cron + pg_net, Vault secret). Blocked: extensions off, MCP read-only, no stable Preview alias for rainmakers.it. |
| 13 | Docs / commit / deploy | done (push pending) | Commits d62ae76, 91db722, bb10db0, f79726e on local `preview/rainmakers` (4 ahead of origin). Preview READY: https://rainmakers-irmnrha3c-rainmakers3.vercel.app (commit f79726e, public, no login). Checks: typecheck, lint (0 errors), 102 tests, build. |

## Pending approvals (one cumulative authorisation, see the final report of 2026-12-01)

- Live E2E on Preview after the SQL: 5 synthetic submissions (one per form) with the account tecnico di lettura as test recipient; Airtable staging (5 records), Brevo lists 6/9–12 (contact added), 5 welcome emails + 1 double opt-in email to the same test recipient, 5 internal notifications to info@rainmakers.it; cleanup by exact ids.
- Create the RM_* contact attributes in Brevo; enable pg_cron + pg_net on Supabase for the Preview retry schedule.

## Audit 2026-12-02 (real state, read-only)

- Supabase: 2026-12-01 tracking columns still NOT applied (forms answer 500); pg_cron / pg_net not installed; MCP read-only.
- Airtable: one base `appvqTL4nbC6uzOQ6` "RAINMAKERS_OS_PUSH DA SUPABASE" = master + staging + Italian Rainforest tables; both PATs reach the whole base.
- Brevo: only sender `team@rainmakers.it`; domain rainmakers.it NOT authenticated; lists 6/9–12, templates 5–9 present; no RM_* attribute; no webhook.
- Vercel: no stable Preview alias for the rainmakers.it project; local branch ahead of origin (push needs the user's login).

## Done after the cumulative approval (2026-12-02)

- Brevo: attributes RM_SUPABASE_ID, RM_FORM, RM_SOURCE, RM_LANGUAGE, RM_ORGANIZATION (text), RM_NEWSLETTER_CONSENT (boolean) created; webhook #2717970 "unsubscribed" → Preview alias (probe: other lists ignored).
- Airtable: isolated table "RM OS TEST" `tblDmnnhRt4jFAbtn` (16 master fields, no data) = `CRM_MASTER_TARGET_TABLE_ID` in Preview.
- Vercel Preview vars: CRM_EMAIL_DRY_RUN=0, INTERNAL_NOTIFICATION_DRY_RUN=0, CRM_MASTER_TRANSFER_ENABLED=1, CRM_MASTER_TARGET_TABLE_ID, BREVO_RM_ATTRIBUTES=1, NEXT_PUBLIC_SITE_URL=alias.
- Deploy `dpl_GGtnh4hAqDxVJESvbJfYvzRvyMp1` (commit 331a8e3) READY; stable alias https://rainmakers-preview-rainmakers3.vercel.app. /it /en /it/news 200; cron routes 401 without secret.
- Real on Preview: /api/cron/crm-master → target "isolated", recwfJ2vx61RqACP7 marked NOT READY, cleanup dry-run; SMTP health: connected, STARTTLS + auth OK, dryRun false.

## INCIDENT 2026-12-02 — master RAINMAKERS OS empty

`tblrIdWOLLeGADUuP`: 2195 records, ALL fields empty (view "ALL" and whole table); same for "ITALIAN RAINFOREST DB/MAP"
(first 100 records empty). On 2026-12-01 the KPI read 783 / 527. Not caused by the site (KPI token read-only; master
writes are off / isolated). The KPI guard rejected the result (`implausible_result`): the site shows the snapshot, never
zeros. Team: Airtable → base → history / snapshots (restore), and check who changed the base after 2026-12-01.

Update 2026-12-02 (later): master restored (records populated again, read-only check). Preview KPI still on
snapshot until the next cache refresh (`KPI_REFRESH_HOURS`) or a manual `POST /api/kpi/refresh` with the Preview
`CRON_SECRET`. Re-check after the user's "confermo": SQL 2026-12-01 / 2026-12-02 still NOT applied, pg_cron / pg_net
still NOT installed → phases B–D still blocked.

## Next step (2026-12-02: superseded list below kept for history)

0. User: SQL 2026-12-01 then 2026-12-02; pg_cron/pg_net + Vault secret; push; Preview alias; Drive share; cumulative test approval.

1. User: apply the SQL (phase 3), push the branch, share the Drive folder, verify `info@rainmakers.it` in Brevo.
2. Then: run the Preview E2E with the 3 authorised test recipients (approval list in the final report), clean up the synthetic records by exact id.

## Audit 2026-12-08 (final master prompt, slots 1–3 — real state, read-only)

- Supabase: 2026-12-01 tracking columns still NOT applied (no `is_test`, `welcome_*`, `brevo_*` on the 4 request
  tables) → real submissions fail; `pg_cron` / `pg_net` not installed (`supabase_vault` 0.3.1 present); MCP is
  `read_only=true`, so Claude cannot apply SQL.
- Brevo: senders `team@rainmakers.it` (active) and `info@italianrainforest.org` (Italian Rainforest, never used);
  `info@rainmakers.it` NOT a sender; domain rainmakers.it NOT authenticated.
- Google: account tecnico di lettura signed in (Docs + Drive read-only OK); folder "SITO RAINMAKERS" → 0 results (not shared).
- Preview alias https://rainmakers-preview-rainmakers3.vercel.app (commit 4dbe7ff): /it and /en `data-kpi-source="airtable"`
  (KPI live from the master); `/api/cron/crm-sync` and `/api/cron/crm-master` → 401 without the secret.
- Phases B–D of the master prompt stay blocked on the same user actions (SQL, extensions, Drive share, sender).

## Supabase pre-check 2026-12-08 (read-only)

`docs/crm/SUPABASE_SQL_PRECHECK_2026-12-08.md`: the three realign SQL files are additive, re-runnable, compatible with
the remote schema (5 empty tables, RLS on, no policy, no trigger) and with the code. No local backup (nothing to back
up: 0 rows, 0 objects). The Tobia checklist of 2026-11-26 is superseded for the five forms (do NOT archive the tables);
`reviews` / `site_annotations` still missing (separate SQL on request). Waiting for the user: step 1 (tracking columns).

## Google Docs live copy sync (2026-12-08) — implemented locally, NOT active

`docs/google-docs-copy-sync.md`, `scripts/copy-sync/`, `.github/workflows/copy-sync.yml` (switch off; Workload Identity
Federation, SA key only as fallback), skill `/rm-copy-sync`, 20 tests (`npm run test:copy-sync`). Old master audit
(144 pending suggestions, 8 comments, 305 differences) archived outside the public repository. Format A chosen: the team
pasted the keyed "ID | Italiano | English" tables into the master doc (same ID, still .docx, Drive version 257);
validated read-only: 12 sections, 31 tables, 605 rows, 1 210 texts, 0 differences, 0 suggestions/comments → official
master. Public copy-sync PRs accepted by the user. Technical account email removed from public files. Typecheck, lint,
tests, build OK. Not authorised yet: real sync, cloud scheduler, remote secrets, commit/push, deploy. Next: Google
Cloud project + service account + WIF (step by step), then GitHub variables, baseline, test run.

## Brevo double opt-in template 18 + sender info@ (2026-12-08) — local, tests only

Done manually by the user in Brevo: domain rainmakers.it authenticated (Brevo code, DKIM, DMARC); sender changed from
team@ to info@rainmakers.it "Il team di Rainmakers"; templates 5–9 checked; transactional template 18 "DOUBLE OPT-IN -
GOCCE DI INNOVAZIONE" (buttons `{{ params.DOIurl_IT }}` / `{{ params.DOIurl_EN }}`). Code (local, not deployed):
`BREVO_DOI_TEMPLATE_ID=18` → template 18 with DOIurl/DOIurl_IT/DOIurl_EN/FIRSTNAME/LASTNAME, HTML fallback, no fallback
after an ambiguous error; Rainmakers templates allowlist 5–9 + 18, IR 2/10/11 refused. `.env.local` BREVO_FROM_EMAIL →
info@. Tests: `test:pipeline` 27/27 (8 new DOI cases). Next: Vercel Preview vars (BREVO_DOI_TEMPLATE_ID=18,
BREVO_FROM_EMAIL, BREVO_FROM_NAME), deploy (approval), then real IT/EN tests to an allowlisted address (approval).

## Brevo keys split + lists check (2026-12-08) — local

User (Brevo): lists 6, 9, 10, 11, 12 verified (0 contacts each); website key "Rainmakers Website Integration"
(Transactional All, Contacts All, Account Read, Webhooks R/W); new key "RAINMAKERS - GOCCE DI INNOVAZIONE" (Email
campaigns All, Contacts Read, Account Read); SMTP key "RAINMAKERS WEBSITE SMTP" (smtp-relay.brevo.com:587, from
info@rainmakers.it). Code: `scripts/editorial/gdi-issue.ts` now uses only `BREVO_GDI_API_KEY` (refused if missing or equal
to `BREVO_API_KEY`), list 6 only (re-checked on Brevo before sending, segments refused), @rainmakers.it sender only,
test sends need `--i-approve-test-send`. `test:editorial` 5/5. SMTP config consistent (port 587, requireTLS, TLS 1.2+).
Next: user pastes the key into `.env.local` (empty `BREVO_GDI_API_KEY=` line prepared), then a read-only check.

## Final read-only audit (2026-12-08, evening) — local fixes only

- Vercel Preview: BREVO_FROM_EMAIL/NAME, BREVO_SMTP_FROM, INTERNAL_NOTIFICATION_EMAIL, CRM_EMAIL_DRY_RUN,
  INTERNAL_NOTIFICATION_DRY_RUN, CRM_TEST_RECIPIENTS, BREVO_GDI_LIST_ID updated 2026-12-08 16:01–16:07 (values
  "sensitive": not readable). **BREVO_DOI_TEMPLATE_ID missing in every environment** (until added: HTML confirmation).
- Editorial key BREVO_GDI_API_KEY (local only): account 200, list 6 200 (0 subscribers), campaigns read 200, contacts
  read 200; transactional / templates / webhooks 403 (as declared); differs from BREVO_API_KEY; website key → campaigns
  403. Not in git (history, tree), logs or transcripts. Campaign sender now info@rainmakers.it only.
- Webhook 2717970: marketing, event unsubscribed, URL Preview `/api/webhooks/brevo` with `Authorization: Bearer` (secret
  rotated 2026-12-17, the `?secret=` URL variant removed and refused); POST without/with old secret → 401; Italian Rainforest has its own webhook (2718348, its own host), untouched.
- DOI fallback: HTML only after a template refusal (HTTP 400/404); 401/403/other → no fallback; 5xx/429/timeout →
  ambiguous, no fallback. `test:pipeline` 28/28.
- Every send path checks its dry run (transactional, template, SMTP). Campaigns: explicit flags only.
- Preview currently indexable (deployed build); noindex fixed locally, live from the next deploy.
- Recheck 2026-12-08 after 16:18: BREVO_DOI_TEMPLATE_ID present, Preview only, no branch scope (created 16:16, updated
  16:18; it did not exist at the previous audit), absent from Production. 29 Preview variables, all expected ones
  present; no branch-scoped variables. Vercel Git link still points to `Rainmakers2026/Rainmakers.it` (repo id
  1407040901, 404 on the public GitHub API: deleted, renamed elsewhere or private without access); the real repository
  `Rainmakers2026/Rainmakers.it-website` has `preview/rainmakers` → that is why Vercel "does not find" the branch.
  Fix = reconnect the Git repository (docs/preview-url.md, needs approval). Branch scope is not needed for env vars.

## Vercel ↔ GitHub reconnected + permanent Preview URL decision (2026-12-08, late)

User (Vercel): old repo disconnected, `Rainmakers2026/Rainmakers.it-website` connected, Ignored Build Step "Only build
pre-production", Production domains unchanged, BREVO_DOI_TEMPLATE_ID Preview only. Decision: permanent Preview URL =
https://rainmakers-preview-rainmakers3.vercel.app/it (no shorter name). Read-only check: link OK (repo id 1407333087,
`preview/rainmakers` at ab330c9); **Production Branch = `feat/website-optimization`, not `main`** (to fix by hand);
no Git deployment yet, no new Production deployment; 29 Preview variables; domain `rainmakers-preview.vercel.app`
attached to `preview/rainmakers` serving an old deployment (2026-11-26); the permanent URL is a manual alias → to make it
follow the branch, add it as a project domain with Git branch `preview/rainmakers` (approval). From now on a push to
`preview/rainmakers` deploys Preview automatically. Docs: `docs/preview-url.md`, CLAUDE.md.

### Technical checklist (consolidated)

| Item | State | Who |
|---|---|---|
| DOI template 18, sender info@, key split, list 6 only, webhook, dry runs | done locally, tested | — |
| Noindex outside Production | done locally; live Preview still indexable until deploy | commit/deploy approval |
| Vercel Preview variables (29) | done | — |
| Vercel Production Branch → `main` | to do | user (dashboard) |
| Permanent URL as branch domain; short domain kept or removed | to do | user approval + dashboard |
| 4 separate commits + push = Preview deploy + `preview:verify` | to do | user approval (GitHub login) |
| SQL: tracking columns, master transfer, pg_cron/pg_net + Vault + scheduler, reviews/site_annotations | blocked | Tobia |
| Real E2E tests: 5 forms + DOI IT/EN + unsubscribe (dry runs off temporarily) | blocked by SQL | user approval after Tobia |
| Rotate AIRTABLE_SYNC_PAT (exposed) — done 2026-12-22; assess Preview CRON_SECRET | partly done | user |
| Google Cloud + WIF for copy sync (cloud automation stays suspended) | to do | user, step by step |
| Optional: website Brevo key Webhooks permission → None | optional | user |

## Permanent Preview URL = short domain (2026-12-08, latest decision)

User: permanent URL https://rainmakers-preview.vercel.app/it (domain attached to `preview/rainmakers`, like Italian
Rainforest); legacy alias https://rainmakers-preview-rainmakers3.vercel.app kept (integrations). Read-only: project ID
matches; panel shows Production Branch `main`, API returns `feat/website-optimization`, `main` does not exist on GitHub
(default branch `feat/website-optimization`) → discrepancy documented, no practical effect while builds skip
non-Preview. Short domain serves 2026-11-26, legacy alias 2026-12-08 10:09; the legacy alias does not follow the branch
→ proposal: add it as a second branch domain (approval). `preview:verify -- --all` prepared (both URLs, same
deployment, commit). Supersedes the "legacy URL as permanent" entry above.

## Production validation + B2/B3/B4 preparation (2026-12-16)

- Read-only validation: Production never received the site (Vercel Production = static deployment of 2026-10-06;
  rainmakers.it on the old Apache server); Supabase `wxdocf…` lacks the tracking columns (every valid form submission
  fails, 0 rows everywhere); Production misses the SMTP variables; the map embed would have used the Italian
  Rainforest Preview. Verdict NO-GO for 2026-12-16 evening.
- B3 done (commit 119099d, Preview): `lib/rainforest-config.ts` — Production: official links, map embed OFF by default,
  `NEXT_PUBLIC_RAINFOREST_EMBED=on` after the Italian Rainforest go-live, never a vercel.app URL; Preview unchanged.
- B2 handover for Tobia: `docs/crm/SUPABASE_REALIGN_HANDOVER_2026-12-16.md` (files 1–2 only, backup, validation, rollback).
- B4 + firewall + Brevo template 18 / plans + legal checklist + E2E plan + Production Branch + deploy/rollback + time
  plan: `docs/release/PRODUCTION_RELEASE_PLAN_2026-12-16.md`.
- Legacy Preview alias moved to the latest validated Preview deployment (authorised); rollback command in docs/preview-url.md.
- Next step: Tobia runs B2; Charlotte sets the SMTP Production variables; then E2E on the Preview (approval for real emails).

## Production preparation, phase 2 (2026-12-16, evening)

- Review form switch (`lib/feature-switches.ts`, `NEXT_PUBLIC_REVIEWS_FORM`, default off everywhere): no review
  button/popover; `POST /api/review` → 404 `reviews_disabled` (no 500, nothing stored). Carousel unchanged.
- Gocce confirmation page: the welcome email is mentioned only when one is queued (`welcomeEmail` in the confirm API).
- Preview variable `NEXT_PUBLIC_RAINFOREST_EMBED=off` (Preview only): no Italian Rainforest map / request on the Preview.
  Not switched back on automatically: wait for the confirmed Italian Rainforest go-live.
- Vercel Firewall: one custom rule, forms-only POST rate limit 10/60 s per IP, LOG mode (webhooks, crons, health, KPI,
  annotations excluded).
- SMTP Production: `.env.local` credentials authenticate (no email sent); transfer script
  `scripts/vercel/set-smtp-production.mjs` (values never printed) waits for Charlotte's confirmation of the key.
- B2 still with Tobia (handover + completion criteria). Next: B2 + SMTP, then E2E on the Preview (approval for emails).

## Production preparation, phase 3 (2026-12-17)

- SMTP Production: dedicated key (option B) verified (auth only, no email) and the 4 `BREVO_SMTP_*` variables added to
  Vercel Production by `scripts/vercel/set-smtp-production.mjs --apply` (values never printed). Effective at deploy.
- B2 still not applied (read-only check: 0/15–16 tracking columns, 0 rows, no `reviews`). Post-migration check:
  `npm run -s supabase:verify` (read-only; `--before` for the pre-flight snapshot).
- Fixes: request-form success text promises a confirmation email only when a welcome is queued; newsletter failure
  shown; Gocce anti-bot timer from mount; pipeline/cron isolated per environment (`is_test`); `/api/lead` and
  `/api/community` off (404, `LEGACY_FORMS_ENABLED`). Tests: test:api 21, test:pipeline 30.
- Firewall: 0 events via API (LOG matches to be checked in the dashboard); 429 switch script ready, not applied.
- Real E2E plan with one grouped approval: `docs/release/E2E_REAL_TEST_PLAN_2026-12-17.md`.

## Production preparation, phase 4 (2026-12-17)

- SMTP Production: the 4 variables are present (HOST/FROM Config, USER/PASSWORD Sensitive, added 2026-12-17).
- B2 still not applied (`npm run -s supabase:verify` → FAIL, 0 rows): the forms cannot store until Tobia runs it.
- Gocce subscribe idempotent under concurrency (unique-index conflict → pending_recent, atomic claim on re-subscribe);
  test:pipeline 30. Preview-only `GET /api/diagnostics/pipeline` (booleans, counts, domains): on 7b590c0 both email
  simulations are ON in Preview, allowlist = 1 address, syncs on, DOI template id set.
- E2E option 1 chosen; definitive approval text + 2 addresses to confirm in docs/release/E2E_REAL_TEST_PLAN_2026-12-17.md §6.
- Firewall: dashboard not accessible from this session; no evidence the rule acts yet (API: 0 events).
- Production release prepared (clean worktree build OK, `scripts/release/production-preflight.mjs`), not executed.

## B2 applied (2026-12-22)

- Executed by Charlotte in the Supabase SQL Editor of `wxdocfsqonmhkmhokfhf` (team decision of 2026-12-22: B2 done by
  Charlotte + Claude instead of Tobia), guided step by step; Claude executed nothing on the database.
- Pre-flight 08:05 UTC: 0 rows on the five tables, migrations 0001–0004, 0 policies. Backup: last daily dashboard backup
  of the night of 2026-12-22 (daily only, no PITR); 0 rows, so no data at risk; rollback = the two `_down.sql` files.
- Ran `supabase/realign/B2_EXECUTE_ALL_IN_ONE.sql` (regenerated, identical to the committed bundle): final select
  3 rows × registry_columns = 3, no PRECHECK/POSTCHECK error. File 3 (preview scheduler) NOT run.
- Validation: `npm run -s supabase:verify` → PASS (15/15, 3/3, 16/16, rows 0); RLS true on the five tables, 0 policies,
  5 idempotency/email indexes. `reviews` still absent (review form stays off, §7 of the handover).
- Next: Security Advisor check, then the real E2E test on the Preview (docs/release/E2E_REAL_TEST_PLAN_2026-12-17.md).

## Real E2E on Preview (2026-12-22)

Approved by Charlotte (Preview only, option 1 of `docs/release/E2E_REAL_TEST_PLAN_2026-12-17.md`). Test inboxes
A = team@rainmakers.it, B = team+e2e@rainmakers.it. Preview deployment under test: dpl_B2oA2JHXusD69neDdkj9jx3Vxu7H
(fbf33a0), diagnostics during the run: both simulations off, allowlist 2 (rainmakers.it), DOI template off (HTML).

| # | Test | Result |
|---|---|---|
| 1 | Innova la tua azienda | PASS — 200; row is_test, Airtable SYNCED, Brevo SYNCED (list 9), welcome 6 SENT, info@ notified |
| 2 | Accelera + PDF | PASS — row + `join-documents` object, welcome 7 SENT, info@ notified |
| 3 | Giveback | PASS — welcome 8 SENT, info@ notified |
| 4 | Lavora con noi + CV | PASS — row + object, welcome 9 SENT, info@ notified |
| 5 | #1 resubmitted (same idempotency key) | PASS — `duplicate: true`, still one row, no extra email |
| 6 | Request form + Gocce box | PASS — `newsletter: pending`, PENDING row, HTML confirmation to A |
| 7 | Gocce IT | PASS — pending → confirmation email → confirm page 200 → `confirmed`, SUBSCRIBED, Airtable + list 6, welcome 5 |
| 8 | Gocce EN (B re-subscribes after #10) | PASS — EN confirmation email, EN confirm page, `confirmed` |
| 9 | Same address again | PASS — `already` |
| 10 | Unsubscribe link from #7 | PASS — page 200, `unsubscribed` |
| 11 | Validation / honeypot / too fast / wrong origin | PASS — 422 / silent 200 (nothing stored) / silent 200 / 403 |
| 12 | `/api/review`, `/api/lead`, `/api/community` | PASS — 404 |
| 13 | `GET /api/cron/crm-sync` (Bearer) | PASS — 200, 0 rows due, nothing else touched |
| 14 | `/api/notify/health` (Bearer) | PASS — SMTP connected, STARTTLS + auth OK, dryRun false |

Note: the "Newsletter: nuova iscrizione confermata" notification (legacy `lib/brevo/notify.ts`) has no
`[TEST PREVIEW]` prefix, unlike the five SMTP triggers.

Cleanup (same session): 7 Supabase rows deleted by id + `is_test=true` (rows back to 0, `supabase:verify` PASS),
2 storage objects deleted, 6 Airtable staging records deleted (never the master), Brevo contact A restored to its
pre-test state (no lists, FIRSTNAME/LASTNAME only), contact B deleted (did not exist before). Transactional logs stay.
Preview variables restored: CRM_EMAIL_DRY_RUN=1, INTERNAL_NOTIFICATION_DRY_RUN=1, BREVO_DOI_TEMPLATE_ID=18;
CRM_TEST_RECIPIENTS now holds A and B (the previous single nuvolab.com address could not be read back).
No Production deploy or Production variable change.
- Inbox check (Charlotte, 2026-12-22): all E2E and "[PROVA 5–9]" emails received in team@ / info@, none in spam.
  Welcome button opens https://www.rainmakers.it/it (checked by Charlotte).

## Exits connected: NEWSLETTER RM UNSUBSCRIBED USERS + RM - USERS OUT (2026-12-22)

- Decision (Charlotte): unsubscribes are *moved* from SUBSCRIBED to UNSUBSCRIBED; RM - USERS OUT holds both rejected
  requests (MASTER ACTION = REJECT) and erasures on request (DELETE). Design and fields:
  `docs/crm/RAINMAKERS_CRM_INTEGRATIONS_AND_AUTOMATIONS.md` §17. Commit fa68eaa.
- Airtable schema (meta API, 22/12): 11 fields + MOTIVO on RM - USERS OUT, 16 fields on NEWSLETTER RM UNSUBSCRIBED
  USERS, MASTER ACTION / MASTER SYNC STATUS / MASTER SYNC ERROR on WORK WITH US. Template fields and the 3 sample records
  of each of the two tables left untouched.
- Switches: `CRM_NEWSLETTER_UNSUB_MOVE_ENABLED`, `CRM_USERS_OUT_ENABLED` — off by default, set to 1 on Vercel Preview
  (branch preview/rainmakers) on 22/12; in the Production preflight ABSENT list.
- Tests: test:pipeline 35 (new #34: move, failure → ERROR + retry by cron, switch off), test:master 14 (5 new: off by
  default + transfer skips exits, REJECT, DELETE without personal data, idempotency / NOT READY / other environment,
  allowlist); full `npm test`, typecheck, lint (0 errors), build OK.
- Real check (synthetic data, local run of the same code against the real staging services, emails simulated — the
  Preview CRON_SECRET is a sensitive variable that cannot be read back, so the cron endpoint was not called): Gocce
  subscriber synced to SUBSCRIBED → unsubscribe → moved (UNSUBSCRIBED record created, SUBSCRIBED record deleted, row
  airtable_record_id null / SYNCED); corporate REJECT → OUT record RIFIUTATA (with organisation, email, notes), staging
  deleted, Supabase row kept with staging_deleted_at; job DELETE → OUT record CANCELLAZIONE without personal data, list 12
  removal (address unknown to Brevo, no contact created), CV object, Supabase row and staging record deleted.
  Cleanup: 2 OUT records, 1 UNSUBSCRIBED record and the 2 remaining Supabase rows deleted; supabase:verify rows 0, PASS.
- Open: retention period of the exit registers (legal doc, Part 2); UNSUBSCRIBE CHANNEL cannot tell link from Brevo
  webhook (not stored in Supabase); a DELETE does not touch a Gocce subscription with the same address.

## Staging cleanup (2026-12-22)

- Charlotte asked to clean the Airtable staging tables. 25 records deleted, none with personal data: 21 empty rows
  created with the tables (0 fields, or only the automatic "Attachment Summary") + 4 leftovers of the 2026-11-26 tests
  (only SUPABASE ID and status fields; the Supabase rows no longer exist). Tables now empty: INNOVATE YOUR COMPANY,
  ACCELERATE YOUR STARTUP, JOIN THE GIVEBACK, WORK WITH US, NEWSLETTER RM SUBSCRIBED USERS, NEWSLETTER RM UNSUBSCRIBED
  USERS, RM - USERS OUT. Master, RM OS TEST and IRF tables untouched.

## AIRTABLE_SYNC_PAT rotated (2026-12-22)

- New token created by Charlotte ("Rainmakers sito – sync staging (22-12-2026)", base IRF `appvqTL4nbC6uzOQ6` only,
  data.records:read/write + schema.bases:read), pasted by her into `.env.local`; copied by Claude to Vercel Preview from
  the file (value never shown). Production has no `AIRTABLE_SYNC_PAT` (CRM sync off): set it at the forms go-live.
- Checks: read, schema and a write/delete probe OK; Preview rebuilt (9f6740c) and one synthetic "Lavora con noi"
  submission → Airtable + Brevo SYNCED with the new token, welcome BLOCKED (not allowlisted), then deleted (Supabase row,
  Airtable record, Brevo contact). Old token "Rainmakers Website Integration" revoked by Charlotte.
