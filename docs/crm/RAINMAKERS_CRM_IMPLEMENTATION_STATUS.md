# Rainmakers.it — CRM implementation status (checkpoint)

Persistent checkpoint of the CRM work: read this first after a context reset. Architecture and IDs:
`docs/crm/RAINMAKERS_CRM_INTEGRATIONS_AND_AUTOMATIONS.md`. Never write secret values here.

_Last update: 2026-12-08_

## Phase log

| # | Phase | State | Notes |
|---|---|---|---|
| 1 | Audit | done | Git: local `preview/rainmakers` 3 commits ahead of origin (push needs the user's Git credentials). Supabase: the 5 tables still lack the tracking columns. Vercel: deployments target `rainmakers3/rainmakers.it`; Preview crons are not run by Vercel. |
| 2 | Credentials and Preview isolation | done (rotation pending) | `AIRTABLE_SYNC_PAT` in `.env.local` / Vercel Preview is the token exposed in a screenshot → replace before final activation. `.env.local` is git-ignored. Preview: `is_test` rows, emails only to `CRM_TEST_RECIPIENTS`, `CRM_EMAIL_DRY_RUN=1`, `INTERNAL_NOTIFICATION_DRY_RUN=1`. |
| 3 | Website → Supabase | code done, blocked live | Needs `supabase/realign/2026-12-01_crm_tracking_columns.sql` applied (blocked twice by the permission system: the user runs it in the SQL editor). Until then the forms answer 500 and store nothing. |
| 4 | 5 SMTP triggers | done (simulated) | `lib/notify`. SMTP connect/STARTTLS/auth verified from local and from Vercel Preview. Real test sends wait for the user's approval and a verified sender `info@rainmakers.it`. |
| 5 | Supabase → Airtable | done in code; live-tested with synthetic records (then deleted) | Field mapping on the real field names; upsert on SUPABASE ID; review/master fields never written. |
| 6 | Supabase → Brevo | done in code; list 9 live-tested | Writes FIRSTNAME/LASTNAME only. `SUPABASE_ID` / `SOURCE_FORM` attributes exist in the shared account (probably Italian Rainforest): never written. Rainmakers-specific `RM_*` attributes ready behind `BREVO_RM_ATTRIBUTES=1`, to be created in Brevo after approval. |
| 7 | Welcome emails | done in code (transactional API, one mechanism) | Templates 5–9 active; their sender is `team@rainmakers.it`. `BREVO_WELCOME_SENDER_EMAIL` / `_NAME` override it once `info@rainmakers.it` is verified. Native Brevo automations on lists 6/9–12 must stay off (not listable via API: check the dashboard). |
| 8 | Gocce di Innovazione | done in code | Double opt-in, signed links, list-only removal, webhook endpoint ready (not registered in Brevo). Brevo global blocklist limitation documented. |
| 9 | KPI | done, live | Airtable master → 783 / 527, shared cache 6 h, manual refresh verified on Preview. |
| 10 | Google Docs → NEWS + Brevo | code done, blocked live | Drive folder "SITO RAINMAKERS" not visible to tools@nuvolab.com (0 results). Workflow: `scripts/editorial/gdi-issue.ts`. |
| 11 | Cloud reliability | done in code | Immediate processing after each request + `/api/cron/crm-sync` (daily Vercel cron in Production). Preview has no scheduler: proposal = Supabase pg_cron + pg_net (needs approval). |
| 12 | E2E | partial | Local suites green; Preview: pages, KPI, cron auth, webhook auth, SMTP health, triggers (simulated) verified. Full CRM E2E waits for step 3. |
| 14 | Flow C: approval → master → 24 h cleanup | done in code; real read-only dry-run | `lib/pipeline/master.ts`, `/api/cron/crm-master`, 9 tests. Transfer OFF, cleanup dry-run by default. Needs `2026-12-02_crm_master_transfer.sql`; real test needs an isolated Airtable table (or approval for one synthetic master record). |
| 15 | Preview scheduler | SQL ready, blocked | `2026-12-02_preview_scheduler.sql` (pg_cron + pg_net, Vault secret). Blocked: extensions off, MCP read-only, no stable Preview alias for rainmakers.it. |
| 13 | Docs / commit / deploy | done (push pending) | Commits d62ae76, 91db722, bb10db0, f79726e on local `preview/rainmakers` (4 ahead of origin). Preview READY: https://rainmakers-irmnrha3c-rainmakers3.vercel.app (commit f79726e, public, no login). Checks: typecheck, lint (0 errors), 102 tests, build. |

## Pending approvals (one cumulative authorisation, see the final report of 2026-12-01)

- Live E2E on Preview after the SQL: 5 synthetic submissions (one per form) with tools@nuvolab.com; Airtable staging (5 records), Brevo lists 6/9–12 (contact added), 5 welcome emails + 1 double opt-in email to tools@nuvolab.com, 5 internal notifications to info@rainmakers.it; cleanup by exact ids.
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
- Google: tools@nuvolab.com signed in (Docs + Drive read-only OK); folder "SITO RAINMAKERS" → 0 results (not shared).
- Preview alias https://rainmakers-preview-rainmakers3.vercel.app (commit 4dbe7ff): /it and /en `data-kpi-source="airtable"`
  (KPI live from the master); `/api/cron/crm-sync` and `/api/cron/crm-master` → 401 without the secret.
- Phases B–D of the master prompt stay blocked on the same user actions (SQL, extensions, Drive share, sender).
