# Rainmakers.it — notes for Claude Code

Next.js 15 (App Router) one-page site, IT/EN (`app/[locale]`), deployed on Vercel. Copy lives in `content/it`,
`content/en` and `content/data`; components in `components/`. PRD: `docs/PRD-Rainmakers-Website-Optimization.md`.

## Checks

`npm run typecheck` · `npm run lint` · `npm test` (validation, API, Brevo, CRM, KPI, annotations, copy sync, content) · `npm run build`.

## Data sources

- **Forms → Supabase** (source of truth for what the site collects): SECURITY DEFINER functions of
  `supabase/migrations/0010_crm.sql` and later, called with the service key (`lib/crm/db.ts`). Docs: `docs/crm/README.md`.
- **Forms / newsletter pipeline** (`lib/pipeline/`, doc: `docs/crm/RAINMAKERS_CRM_INTEGRATIONS_AND_AUTOMATIONS.md`):
  one Supabase table per form + `newsletter_subscribers` → Airtable staging base `appvqTL4nbC6uzOQ6` (never the master
  `tblrIdWOLLeGADUuP`) and Brevo lists 9–12 / 6 → welcome templates 6–9 / 5; Gocce double opt-in = template 18 (`BREVO_DOI_TEMPLATE_ID`); sender info@rainmakers.it "Il team di Rainmakers". Independent switches
  `CRM_SYNC_AIRTABLE_ENABLED`, `CRM_SYNC_BREVO_ENABLED`, `CRM_WELCOME_ENABLED` (ON in Preview only). Outbox = state
  columns on each row (`supabase/realign/2026-12-01_crm_tracking_columns.sql`), retries via `/api/cron/crm-sync`
  (Bearer `CRON_SECRET`). Outside Production rows are `is_test` and emails go only to `CRM_TEST_RECIPIENTS`.
  `lib/crm/sync.ts` and the 0010 `contacts` flow are legacy (no longer called by the routes).
- **Approval → master → cleanup** (`lib/pipeline/master.ts`, `GET /api/cron/crm-master`): the only code allowed to write
  to the master; 3 player tables only, APPROVAZIONE MANUALE + MASTER ACTION CREATE/UPDATE, duplicate check, staging
  deleted ≥ 24 h after a verified transfer. `CRM_MASTER_TRANSFER_ENABLED` off and `CRM_STAGING_CLEANUP=dry-run` by
  default; outside Production only an isolated `CRM_MASTER_TARGET_TABLE_ID`. Exits (2026-12-22): MASTER ACTION REJECT /
  DELETE → table RM - USERS OUT (`CRM_USERS_OUT_ENABLED`); Gocce unsubscribe moves the record to NEWSLETTER RM
  UNSUBSCRIBED USERS (`CRM_NEWSLETTER_UNSUB_MOVE_ENABLED`); both off by default, on in Preview. Preview scheduler: Supabase pg_cron
  (`supabase/realign/2026-12-02_preview_scheduler.sql`).
- **Airtable RAINMAKERS OS → site figures** (read-only, `lib/kpi/rainmakers-os.ts`, PRD §27): organisations mapped and
  based in Italy (Italian Rainforest card and stats). Perimeter = the Italian Rainforest public projection
  (`lib/kpi/taxonomy.ts`, mirror of its taxonomy and publication rules: 21 public types; STARTUP(S), TO VERIFY / ABROAD,
  unknown types and INACTIVE out; duplicates once) — change both projects together; `npm run -s kpi:audit` (read-only)
  reports new MAIN TYPE / STATUS / REGION values. Map embed + Italian Rainforest URLs: `docs/italian-rainforest-map.md`
  (`NEXT_PUBLIC_RAINFOREST_URL`, Preview by default). Table `tblrIdWOLLeGADUuP` of base `appvqTL4nbC6uzOQ6`, its view
  `viwWiCyBD2YCQ2VPk` ("IRF PUBLIC", the one Italian Rainforest publishes; since 2026-12-21); never the staging tables. Shared cache, refresh every `KPI_REFRESH_HOURS` (default 6) with ISR on
  the home page; on errors the last valid figures (or the dated snapshot in `content/shared.ts`) stay — never zeros.
  Manual refresh: `POST /api/kpi/refresh` with `Authorization: Bearer $CRON_SECRET` (reads Airtable first, drops the
  cache only on success). `data-kpi-source` on `<main>` tells whether a page was built from "airtable" or the "snapshot".
  `app/[locale]/layout.tsx` keeps `dynamicParams = true`: with `false`, Next.js 15.5 serves 404 for /it and /en after an
  on-demand revalidation (NoFallbackError). Unknown locales still 404 through `notFound()`.
- The four figures of "Cosa fa Rainmakers" (10+, 30+, 40+, 15) are copy: they are not in the database.

- **CRM checkpoint**: `docs/crm/RAINMAKERS_CRM_IMPLEMENTATION_STATUS.md` (phase log, blockers, next step) — read it
  first and update it after each phase. Brevo contact attributes are shared with Italian Rainforest: write only
  FIRSTNAME/LASTNAME and `RM_*` (`BREVO_RM_ATTRIBUTES=1`), never `SUPABASE_ID` / `SOURCE_FORM`.
- **NEWS + Gocce issue**: manual workflow `npm run news:issue -- <prepare|campaign|publish|test-send|send|status> --id gdi-YYYY-MM`
  (`scripts/editorial/gdi-issue.ts`, articles in `content/news/articles.json`); a list send needs explicit approval.
  Campaigns use only the dedicated key `BREVO_GDI_API_KEY` (local `.env.local`, never on Vercel; never `BREVO_API_KEY`)
  and only list 6; test sends need `--i-approve-test-send`.
- **Copy from Google Docs** (`scripts/copy-sync/`, doc: `docs/google-docs-copy-sync.md`, skill `/rm-copy-sync`): master copy
  document `1lVs1gMbhq808PD1hpMwzI2GFAgmD3rCK` (.docx on Drive, read-only) → only allowlisted copy strings → a dedicated PR,
  never an automatic merge. Cloud workflow `.github/workflows/copy-sync.yml` off until `COPY_SYNC_ENABLED=true` (approval).
- Deploy Preview: Vercel is connected to `Rainmakers2026/Rainmakers.it-website` (2026-12-08), so an authorised push to
  `preview/rainmakers` IS a Preview deployment (`git push` needs the user's GitHub login). Fallback: CLI deploy from a
  clean worktree (never upload `.env.local`) + `vercel alias set`. Production: see "Auto-deploy protocol" below.
- **Preview URL** (`docs/preview-url.md`): the permanent URL is https://rainmakers-preview.vercel.app/it (`PREVIEW_URL`,
  Vercel domain attached to branch `preview/rainmakers`; user decision 2026-12-08). Keep the legacy alias
  https://rainmakers-preview-rainmakers3.vercel.app (`PREVIEW_LEGACY_URL`): integrations use it. Check both with
  `npm run -s preview:verify -- --all --commit <sha>`. The Preview is public and noindex.

## Rules

- Credentials server-side only (never `NEXT_PUBLIC_`), never in logs or commits; `.env.local` is git-ignored.
- Do not touch the Italian Rainforest project, Supabase production or Brevo lists without approval; Vercel Production
  only through the auto-deploy protocol below.
- Notification inbox of every form: info@rainmakers.it. The five internal triggers (4 request forms + Gocce request)
  go through Brevo SMTP (`lib/notify/`, Nodemailer, 587 STARTTLS, vars `BREVO_SMTP_*`, `INTERNAL_NOTIFICATION_EMAIL`),
  independent from the CRM pipeline, awaited, never with attachments; `INTERNAL_NOTIFICATION_DRY_RUN=1` simulates.
  Reviews and confirmed Gocce subscriptions still use `lib/brevo/notify.ts` (Brevo HTTP API).

## Auto-deploy protocol (permanent, user decision 2026-12-17)

At the end of every prompt with publishable site changes, deploy BOTH Preview and Production without asking. Allowed
without further confirmation: graphics, UI/UX, responsive, approved copy, publishable content, approved articles, news,
SEO, redirects, Open Graph, accessibility, performance, security, bug fixes, technical optimisations. Full procedure and
deployment log: `docs/release/AUTO_DEPLOY_PROTOCOL.md`.

1. Implement the changes. 2. Check `git diff` and concurrent changes. 3. Typecheck, lint, relevant tests, E2E, build.
4. One identifiable commit. 5. Preview deploy (push `preview/rainmakers`). 6. Align the legacy Preview alias.
7. Preview smoke test IT/EN (`preview:verify --all --commit <sha>`). 8. Note the current Production deployment
(rollback target). 9. Production deploy of the SAME commit from a clean worktree, `--prod --skip-domain`, after
`scripts/release/production-preflight.mjs`. 10. Smoke test the candidate. 11. `vercel promote`. 12. Smoke test
https://www.rainmakers.it (`X-Rm-Build` = sha). 13. Check the change is visible online. 14. Update checklist, docs and
the deployment log.

Gates that auto-deploy NEVER opens: Supabase B2 and other DB migrations; forms (Gocce, Join, Lead, Community, Contact);
reviews; Italian Rainforest embed in Production; Brevo / e-mail sending; CRM syncs; webhooks and cron; privacy and
consent changes needing legal approval (keep the BOZZA notice); tracking / Meta Pixel; unapproved archive articles;
credentials and permissions. Keep the Production firewall rule in 429 mode. No secrets or personal data, no DNS / SSL /
Italian Rainforest changes. Never promote with failing tests, unauthorised changes or regressions; if Production breaks,
roll back automatically (`vercel promote <previous deployment>`) and verify. Analysis / internal docs only → no deploy,
say the site is unchanged.

## Report after every task that updates the site

Always end with: summary of the changes · test results · deployment status · whether the Preview does or does not
contain the changes yet · the permanent Preview link. Before saying a change is online, check that the deployment is
READY and that the canonical URL serves it (`preview:verify --commit <sha>`). Never use a deployment URL with a hash as
the main link. The report lists: changes, tests and results, commit, Preview deployment ID, Production deployment ID, smoke-test
results, state of the gated features, blockers, available rollback. It always **ends** with:

```
PREVIEW RAINMAKERS AGGIORNATA:
https://rainmakers-preview.vercel.app/it

SITO UFFICIALE RAINMAKERS AGGIORNATO:
https://www.rainmakers.it
```

Write "AGGIORNATA" / "AGGIORNATO" only for a deployment really completed and verified. Otherwise say so on that line
("PREVIEW RAINMAKERS NON AGGIORNATA", "SITO UFFICIALE RAINMAKERS INVARIATO", "… RIPRISTINATO ALL'ULTIMA VERSIONE
STABILE"), still followed by the URL.
