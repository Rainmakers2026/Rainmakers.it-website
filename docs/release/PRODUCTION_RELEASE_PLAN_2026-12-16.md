# Rainmakers.it — first Production release: plan (2026-12-16)

Prepared after the Production validation of 2026-12-16. Priority: the Italian Rainforest go-live of 2026-12-17 09:00 CET —
nothing below touches Italian Rainforest, and no Rainmakers Production action is scheduled before it.
Release stays **manual and controlled** (CLI from a clean worktree). No secret values in this file.

Not authorised yet (each needs an explicit go): Production deployment / promotion, DNS, Production variables, real
emails, Brevo template 18 activation, paid plans, shared integrations, Next/postcss/zod upgrade, Italian Rainforest.

## 1. Production variables (B4)

Vercel → project `rainmakers.it` (team `rainmakers3`) → Settings → Environment Variables → **Production**.
State read on 2026-12-16 (names only): present = SUPABASE_URL / ANON / SERVICE_ROLE (project `wxdocf…`), BREVO_API_KEY,
BREVO_FROM_EMAIL, BREVO_FROM_NAME, BREVO_GDI_LIST_ID, CRON_SECRET, NEWSLETTER_LINK_SECRET, NEXT_PUBLIC_SITE_URL
(`https://www.rainmakers.it`), AIRTABLE_KPI_* (3), AIRTABLE_MASTER_PAT, + Supabase/Postgres integration variables.

### 1a. To add for the first release

| Name | Function | Expected value (non-secret only) | Where to get it | Type | Required | Depends on | CLI |
|---|---|---|---|---|---|---|---|
| `BREVO_SMTP_HOST` | internal notification of the 4 request forms + Gocce request → info@ | `smtp-relay.brevo.com` | — | Config | **yes** | the 3 below | yes |
| `BREVO_SMTP_PORT` | idem (STARTTLS) | `587` | — | Config | recommended (default 587) | — | yes |
| `BREVO_SMTP_USER` | SMTP login | (account login shown in Brevo) | Brevo → SMTP & API → SMTP | Secret | **yes** | — | yes, value via stdin |
| `BREVO_SMTP_PASSWORD` | SMTP key "RAINMAKERS WEBSITE SMTP" | — | Brevo → SMTP & API → SMTP keys (same key as Preview, or a new Production key) | Secret | **yes** | — | yes, value via stdin |
| `BREVO_SMTP_FROM` | sender of the notifications | `info@rainmakers.it` | — (domain authenticated in Brevo) | Config | **yes** | sender active in Brevo (it is) | yes |
| `INTERNAL_NOTIFICATION_EMAIL` | notification inbox | `info@rainmakers.it` | — | Config | optional (same default) | — | yes |

Without the four required SMTP variables the forms still store data, but **info@ receives no notification**.

### 1b. To add later (not needed for the first release)

| Name | Function | Value | Type | When | CLI |
|---|---|---|---|---|---|
| `NEXT_PUBLIC_RAINFOREST_EMBED` | Italian Rainforest map in its popup (B3) | `on` | Config | **after** the authorised Italian Rainforest go-live and the check of `www.italianrainforest.org/{it,en}/embed/map` | yes |
| `BREVO_DOI_TEMPLATE_ID` | Gocce confirmation email with template 18 (HTML fallback without it) | `18` | Config | after template 18 is activated (§3) | yes |
| `BREVO_RM_ATTRIBUTES` | writes only FIRSTNAME/LASTNAME + RM_* attributes (shared Brevo account) | `1` | Config | **before** `CRM_SYNC_BREVO_ENABLED=1` | yes |
| `CRM_SYNC_BREVO_ENABLED` | confirmed Gocce subscribers → Brevo list 6 (+ welcome lists 9–12) | `1` | Config | decision: without it Gocce subscribers stay in Supabase only and are not in list 6 | yes |
| `CRM_WELCOME_ENABLED` | welcome emails (templates 5–9) | `1` | Config | with the Brevo sync | yes |
| `BREVO_WEBHOOK_SECRET` | Brevo → site unsubscribes (route answers only when the Brevo sync is on) | random ≥ 32 chars, distinct from Preview | Secret | with the Brevo sync + a Production webhook in Brevo (marketing, `unsubscribed`, `https://www.rainmakers.it/api/webhooks/brevo?secret=…`) | yes |
| `CRM_SYNC_AIRTABLE_ENABLED`, `AIRTABLE_SYNC_PAT` | staging base sync | `1` / PAT | Config / Secret | decision (staging base `appvqTL4nbC6uzOQ6`) | yes |
| `CRM_MASTER_TRANSFER_ENABLED` | approval → master | — | — | **never** without a separate approval | — |

### 1c. Must NOT be set in Production

`LEADS_MOCK`, `CRM_EMAIL_DRY_RUN`, `INTERNAL_NOTIFICATION_DRY_RUN`, `CRM_TEST_RECIPIENTS`, `CRM_MASTER_TARGET_TABLE_ID`,
`NEXT_PUBLIC_RAINFOREST_URL` with a `*.vercel.app` value (ignored anyway by B3).

### 1d. To verify (values hidden, "sensitive")

`BREVO_FROM_EMAIL` = `info@rainmakers.it`, `BREVO_FROM_NAME` = `Il team di Rainmakers`, `BREVO_GDI_LIST_ID` = `6`
(created 2026-11-27, before the 2026-12-08 sender change applied to Preview): re-enter them if unsure.
Cleanup (optional, after the release): `POSTGRES_*`, `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_JWT_SECRET`,
`SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` are created by the Vercel–Supabase integration and unused by the code:
leave them while the integration is connected.

### 1e. SMTP transfer (one manual confirmation, then automated)

**Done 2026-12-17 (option B):** Charlotte created the dedicated key `RAINMAKERS WEBSITE SMTP - PRODUCTION` and saved it
in `.env.local`; authentication verified (connect + STARTTLS + AUTH, no email), sender `info@rainmakers.it` active in
Brevo, project link `rainmakers.it` (prj_5uJR8…); `set-smtp-production.mjs --apply` added the 4 variables to Production
(HOST/FROM Config, USER/PASSWORD Sensitive), values never printed. `INTERNAL_NOTIFICATION_EMAIL` is not set in
Production: the code default is info@rainmakers.it (correct). Effective at the first Production deploy.

History (2026-12-16):

Checked 2026-12-16: `.env.local` holds the 4 SMTP values (host `smtp-relay.brevo.com`, port 587, login `…@smtp-brevo.com`,
from `info@rainmakers.it`); an authentication test (connect + STARTTLS + AUTH, **no email sent**) succeeded. The SMTP
login is account-wide (Brevo account shared with Italian Rainforest); what makes the credential "Rainmakers" is the
**SMTP key** — only Charlotte can tell which key `.env.local` holds.

One manual step (Charlotte, Brevo → SMTP & API → SMTP, ~5 min), choose one:
- **A — reuse**: confirm that the key in `.env.local` is "RAINMAKERS WEBSITE SMTP" (same key as Preview).
- **B — dedicated Production key (recommended for separation / revocation)**: "Generate a new SMTP key" named
  `RAINMAKERS WEBSITE SMTP - PRODUCTION`, paste it into `.env.local` as `BREVO_SMTP_PASSWORD` (local file only, never in
  chat or Git), keep the same login.

Then (Claude or Charlotte), values never printed, existing Production variables never overwritten:
```bash
node scripts/vercel/set-smtp-production.mjs --i-confirm-rainmakers-smtp-key            # dry run (checks only)
node scripts/vercel/set-smtp-production.mjs --i-confirm-rainmakers-smtp-key --apply    # writes the 4 variables
```
HOST/FROM as Config, USER/PASSWORD as Sensitive; effective at the next Production deploy. With option B the Preview
keeps its own key (Preview and Production revocable separately). Never use an Italian Rainforest key.

## 2. Firewall (rule applied 2026-12-16, LOG mode)

- Team plan **Pro**. Before: no custom configuration (404). Now firewall config v1 with **one custom rule** (authorised):
  `RM public forms POST - rate limit 10/60s per IP (LOG)` — `method = POST` AND `path is any of` `/api/newsletter`,
  `/api/newsletter/confirm`, `/api/newsletter/unsubscribe`, `/api/join`, `/api/review`, `/api/lead`, `/api/community`
  → rate limit, fixed window 60 s, 10 requests, key IP, follow-up action **log** (nothing is blocked).
- Not matched by design: `/api/webhooks/brevo`, `/api/cron/*`, `/api/kpi/refresh`, `/api/notify/health`,
  `/api/annotations*`, `/api/review/session/*`, every GET. Applies to Production and Preview deployments.
- The default OWASP core rule set entries (gen, rce, sqli, xss) appear in the new config in **log** mode (Vercel defaults,
  nothing blocked); no other rule exists.
- Cost: rate limiting is usage-based on Pro (Vercel lists ~$0.50 per 1M allowed requests, regional) — negligible at form
  volumes. Counters are per region.
- False positives: 10 form POSTs per minute from one IP is far above human use (a person sends 1–3); shared office NAT
  or a team running tests from one network could reach it — that is why the rule starts in LOG.
- Logs (2026-12-17): `GET /v1/security/firewall/events` and `/events/summary` → 0 actions over 6 h, including after a
  harmless burst of 12 POSTs to `/api/review` on the Preview (switch off → 404, nothing stored). Either the events API
  does not list LOG-only matches or the Preview requests were not counted: **check in the dashboard** (Firewall →
  Traffic, filter by the rule, 2026-12-16 ≈ 20:06 UTC). Threshold confirmed in the active config: 10 / 60 s per IP.
  With no Production traffic yet, the logs cannot show real false positives before go-live.
- Switch to 429 (prepared, not executed; touches only this rule, refuses if its scope changed, checks that the other
  rules are unchanged):
  ```bash
  node scripts/vercel/firewall-forms-mode.mjs --mode 429                                       # dry run
  node scripts/vercel/firewall-forms-mode.mjs --mode 429 --apply --i-approve-firewall-change   # needs approval
  node scripts/vercel/firewall-forms-mode.mjs --mode log --apply --i-approve-firewall-change   # rollback
  ```
  Recommended moment: right after the Production go-live smoke test (or 1 week of LOG if traffic is expected).
- The app keeps its own per-instance burst limit (5 / 10 min per IP and form) and same-origin / size / honeypot checks.

## 3. Brevo template 18 (double opt-in Gocce) — activation procedure (not executed)

1. Brevo → Templates → transactional → "DOUBLE OPT-IN - GOCCE DI INNOVAZIONE" (id 18) — today `isActive = false`,
   sender info@rainmakers.it.
2. Check the content: buttons `{{ params.DOIurl_IT }}` / `{{ params.DOIurl_EN }}`, `{{ params.FIRSTNAME }}`, no list
   subscription inside the template (the site handles the confirmation itself).
3. Toggle **Active**. Nothing is sent by activating it.
4. Set `BREVO_DOI_TEMPLATE_ID=18` (Preview has it already; Production later, §1b) and redeploy.
5. Test (needs the "real emails" approval): one IT and one EN subscription on the Preview with an allowlisted address
   (`CRM_TEST_RECIPIENTS`) → template email received, link → "confirmed" page. Rollback: deactivate the template —
   the code falls back to the HTML email on a 400/404.
Italian Rainforest's templates (2, 10, 11) are not touched.

## 3b. Brevo sync, welcome emails and webhook — later activation (not executed; plan unchanged)

State: Production has `CRM_SYNC_BREVO_ENABLED`, `CRM_WELCOME_ENABLED`, `BREVO_WEBHOOK_SECRET` unset → confirmed Gocce
subscribers are stored in Supabase (`SUBSCRIBED`, `brevo_sync_status = PENDING`) and are **not** in Brevo list 6 yet;
no welcome email is sent. Nothing is lost: when the sync is switched on, the `crm-sync` cron picks up every row still
`PENDING` (`lib/pipeline/process.ts`).

User messages while the sync is off (fixed 2026-12-16): the confirmation page says "Iscrizione confermata. Benvenuto!"
and mentions the welcome email **only** when the server reports one is actually queued (`welcomeEmail`,
`CRM_WELCOME_ENABLED` + Brevo on). The signup form text ("ti abbiamo inviato un'email… clicca sul link per confermare")
stays true: the double opt-in email is sent through the Brevo API regardless of the sync switches.

Activation (each step needs approval), before the first Gocce campaign to list 6:
1. `BREVO_RM_ATTRIBUTES=1` (Production) — only FIRSTNAME/LASTNAME + RM_* attributes are written (shared account).
2. `CRM_SYNC_BREVO_ENABLED=1` → redeploy → the next `crm-sync` run (07:00 UTC daily, Vercel cron) adds the backlog to
   list 6; check the list count = SUBSCRIBED rows.
3. Decide about the backlog welcome: with `CRM_WELCOME_ENABLED=1` every SUBSCRIBED row still `welcome_status = PENDING`
   receives the welcome (template 5) — possibly days after subscribing. If not wanted, mark the backlog
   `welcome_status = 'SKIPPED'` (SQL, approval) before enabling it.
4. Webhook: `BREVO_WEBHOOK_SECRET` (new random value, Production only) → Brevo → Webhooks → marketing, event
   `unsubscribed`, URL `https://www.rainmakers.it/api/webhooks/brevo?secret=<value>` (after DNS). Italian Rainforest's
   webhooks (2718348, 2744109) untouched.
5. Template 18: §3.

Fixed 2026-12-17 (before any activation):
- Request forms: the success panel says "Ti abbiamo inviato una email di conferma" only when the server reports a
  welcome email (`welcomeEmail` = `CRM_WELCOME_ENABLED` + Brevo on); a failed Gocce confirmation from the request form
  is now shown instead of a plain success.
- Shared Supabase: the `crm-sync` job and every pipeline step only process rows of their own environment (`is_test`
  true = Preview, false = Production). Before this fix a Preview run would have synced real Production people into
  Brevo / Airtable staging and blocked their welcome email.
- Gocce inline form: the anti-bot timer starts when the form is on the page, not on the first focus (fast autofill
  users were silently dropped).

Known limits to plan for at activation: the Production cron runs once a day (`0 7 * * *`), so retries are daily; rows
that exhausted their attempts stay in the query (oldest 25 per table first) — mark them `SKIPPED` if they accumulate.

## 3c. Unlock order of the switched-off features (each needs its own approval)

| Feature | Precondition | Action | Check | Rollback |
|---|---|---|---|---|
| Brevo sync + welcome + webhook | B2 done, E2E passed, backlog decision | §3b steps 1–4 | list 6 count = SUBSCRIBED rows; one welcome to a test inbox | unset the variables, redeploy |
| Template 18 (DOI) | Brevo sync decision not required | §3 | one IT + one EN DOI to a test inbox | deactivate the template (HTML fallback) |
| Italian Rainforest map | Italian Rainforest go-live **confirmed** | §9 (Production) / Preview: `NEXT_PUBLIC_RAINFOREST_EMBED=on` + redeploy | popup shows the map, CSP frame-src | variable `off`, redeploy |
| Review form | `reviews` table created (Tobia, handover §7) | `NEXT_PUBLIC_REVIEWS_FORM=on` + redeploy | E2E review submission + moderation | variable `off`, redeploy |
| `/api/lead`, `/api/community` | not planned (no page uses them) | — | — | — |
| Firewall 429 | go-live smoke test passed | §2 script | a 12-POST burst → 429 after 10 | `--mode log` |

## 4. Brevo plans (shared account Rainmakers + Italian Rainforest)

Account today: **free plan, 300 emails / day** for both projects (DOI + welcome + notifications of Rainmakers and
Italian Rainforest's Rainforest Radar). SMTP notifications to info@ count too.

| Plan (public list prices, Dec 2026, to confirm on brevo.com) | Price | Volume | Notes |
|---|---|---|---|
| Free | €0 | 300 / day | Brevo logo in emails |
| Starter | from ~€9 / month (5,000 emails / month) | no daily cap | logo removal is an add-on; ~€32 for 20,000 |
| Standard | from ~€18 / month (5,000 emails / month) | no daily cap | automation, no logo |
| Professional | from ~€499 / month | — | not needed |

Recommendation: stay on Free for the Rainmakers first release (expected volume: tens of emails per day); watch the
daily count in the days after the Italian Rainforest launch; move to **Starter 20k** if the two projects together
approach ~250 / day or before the first Gocce campaign to list 6 (a campaign to N subscribers consumes N credits).
No purchase without approval.

## 4b. Site switches (2026-12-16)

| Switch | Variable | Production | Preview | Effect when off |
|---|---|---|---|---|
| Italian Rainforest map | `NEXT_PUBLIC_RAINFOREST_EMBED` | not set → **off** | **`off`** (set 2026-12-16, Preview only) | popup without map, no iframe, nothing framed, no request to Italian Rainforest |
| Review form | `NEXT_PUBLIC_REVIEWS_FORM` | not set → **off** | not set → **off** | no "Lascia una recensione" button / popover (testimonials carousel unchanged); `POST /api/review` → 404 `reviews_disabled`, nothing stored or emailed |
| Legacy endpoints `/api/lead`, `/api/community` (2026-12-17) | `LEGACY_FORMS_ENABLED` (server, runtime) | not set → **off** | not set → **off** | 404 `form_disabled`; no page uses them and their tables (`contact_requests`, `community_requests`) do not exist |

Re-enable: set `on` for the environment, redeploy, run the related check (embed: §9; reviews: only after the `reviews`
table exists — Supabase handover §7 — and an end-to-end test). Do not switch the Preview embed back on automatically at
09:00: wait for the confirmed Italian Rainforest go-live.

## 5. Legal check — YouTube and cookie banner (technical facts for the lawyer)

Technical facts (validated 2026-12-16): no cookie and no localStorage set by the site on any page; no Google Tag
Manager, no GA4, no Consent Mode; Vercel Web Analytics (cookieless, aggregated) on every page; the founder TEDx video
(youtube-nocookie.com) **loads and autoplays muted when it scrolls into view**, without a click; the other YouTube
players load only on click; the Italian Rainforest map (B3) is off in Production and, when on, loads only when the
visitor opens its popup; forms send data to Supabase (EU?) / Brevo / Airtable as described in the privacy policy.

Questions for the lawyer:
1. Is a consent banner required given only cookieless first-party analytics? (Garante guidelines 10/06/2021.)
2. Is the autoplay-in-view of a youtube-nocookie player (IP address and device data to Google, YouTube storage inside
   the iframe) acceptable without prior consent, or must it become click-to-load (technical change: drop
   `autoplayInView`, 5 min)?
3. Does the cookie policy need to list Vercel Web Analytics, YouTube (nocookie) and the Italian Rainforest embed as
   third-party content?
4. Privacy policy: data controllers/processors and transfers for Supabase (region of project `wxdocf…` to confirm),
   Brevo (EU), Airtable (US), Vercel (US/EU) — up to date?
5. Is the newsletter double opt-in text and consent version (`privacy_notice_version`) adequate?
6. Italian Rainforest embed: separate controller? Must the popup mention it?

## 6. End-to-end test plan (after B2; real emails need approval)

**Superseded by `docs/release/E2E_REAL_TEST_PLAN_2026-12-17.md`** (controlled recipients, synthetic data, writes per
option, cleanup, single grouped approval). The table below is kept for reference.

Environment: Preview first (`is_test = true`, emails only to `CRM_TEST_RECIPIENTS`), then a Production smoke test with
one team address. Never customer or subscriber addresses.

| # | Test | Expected | Evidence |
|---|---|---|---|
| 1 | "Innova la tua azienda" form, valid | 200; 1 row in `corporate_innovation_requests` (`is_test` true on Preview); notification to info@ (SMTP) | row id, email received |
| 2 | Same submission repeated (double click / retry) | `duplicate: true`, no second row, no second email | — |
| 3 | "Accelera la tua startup" + PDF ≤ 4 MB | row + object in `join-documents` | storage path |
| 4 | Non-PDF renamed `.pdf`; file > 4 MB | 422 / 413, nothing stored | — |
| 5 | "Unisciti al Giveback", "Lavora con noi" (CV PDF) | rows in `giveback_requests` / `job_applications` | — |
| 6 | Gocce IT | `PENDING` row, DOI email (template 18 or HTML), link → `SUBSCRIBED` | — |
| 7 | Gocce EN | same in English | — |
| 8 | Gocce same email again | no duplicate row (`lower(email)` unique), sensible message | — |
| 9 | Unsubscribe link | `UNSUBSCRIBED`, `unsubscribed_at` set | — |
| 10 | Review form (switch off) | no review button; `POST /api/review` → 404 `reviews_disabled`, nothing stored | response JSON |
| 11 | Crons `/api/cron/crm-sync`, `/api/cron/crm-master` with Bearer `CRON_SECRET` | 200, no-op while the switches are off | JSON |
| 12 | `/api/notify/health` with Bearer | SMTP configured, no secret in the answer | JSON |
| 13 | Cleanup | delete the test rows by id (approval), Brevo: no contact added to lists | SQL |

## 7. Production Branch — recommendation

Today: Production Branch = `feat/website-optimization` (19/11, 53 commits behind), `main` does not exist on GitHub,
`scripts/vercel/ignore-build.sh` builds only `preview/rainmakers` and `copy-sync/*` (so no Git push can deploy
Production). **Recommendation: keep it as it is for the first release** — the release is a manual CLI deploy of an
exact commit, and nobody can trigger Production by pushing. After the release: create `main` from the released commit,
make it the default branch and the Production Branch (dashboard), keep the ignore-build step so that `main` still does
not auto-deploy until the team decides otherwise. Changing it now adds risk without benefit.

## 8. Deployment and rollback (not executed)

Prerequisites: B2 done and validated · B4 required variables set · B3 deployed and verified on the Preview · E2E 1–9
green on the Preview · approval of the Production deploy · DNS plan approved.

```bash
# 1. fresh worktree of the exact commit (no .env*, no node_modules: the CLI uploads the folder; there is no .vercelignore)
git fetch origin && git worktree add --detach ../rm-release <sha>
mkdir ../rm-release/.vercel && cp .vercel/project.json ../rm-release/.vercel/   # not `vercel link --yes` (may pull env files)
cd ../rm-release
node scripts/release/production-preflight.mjs --sha <sha>   # read-only: worktree, project link, Production variables on/off
# 2. Production build without touching domains
npx vercel deploy --prod --skip-domain --build-env RM_BUILD_COMMIT=<sha> --scope rainmakers3   # → https://rainmakers-<id>-rainmakers3.vercel.app
# 3. smoke test on that URL (read-only + one approved E2E submission)
curl -sI https://<deployment>/it | grep -iE "x-rm-build|x-robots|content-security"   # build = <sha>, NO X-Robots-Tag, frame-src without italianrainforest
#    /it /en /it/join /it/news /it/privacy /it/cookie → 200; popup Italian Rainforest without map; sitemap/robots allow
# 4. promote (assigns rainmakersit.vercel.app and any attached domain)
npx vercel promote <deployment-url> --scope rainmakers3
# 5. domains (approval): attach www.rainmakers.it + rainmakers.it (redirect apex → www) to the project, then at the
#    registrar: www CNAME cname.vercel-dns.com, apex A 76.76.21.21 (values shown by Vercel); lower TTL beforehand
npx vercel domains inspect www.rainmakers.it --scope rainmakers3   # verification + certificate
```

Prepared 2026-12-17 (not executed): a clean worktree of 7b590c0 without any env file passed `npm ci`, typecheck, `npm
test` and `npm run build`; `production-preflight.mjs` checks the release folder and the Production variables (required
present; Brevo sync / welcome / Airtable / webhook / DOI / embed / reviews / legacy forms / test-only variables absent).
Note: e-mail links use `NEXT_PUBLIC_SITE_URL` (set in Production): before the DNS change a Gocce confirmation link would
open the old Apache site, so the Production Gocce smoke test runs **after** DNS; the request-form smoke test can run on
the deployment URL before promotion.

Rollback:
- Before the DNS change: nothing public changed (Apache site still live); `vercel rollback` or simply do not promote.
- After the DNS change: restore the previous DNS records (apex/www → 46.105.248.129, Apache) — note them before the
  change; propagation follows the TTL. A later bad Production deploy: `npx vercel rollback <previous-deployment> --scope rainmakers3`.
- Database: B2 is additive; see the handover §6.

Times: CLI deploy ~2 min · smoke test 10–15 min · promote < 1 min · domain attach + certificate 5–15 min · DNS
propagation 5 min – 24 h (TTL dependent).

## 9. Italian Rainforest embed — activation after its go-live

1. Italian Rainforest confirms the go-live; check `https://www.italianrainforest.org/it/embed/map` and `/en/embed/map`
   → 200 + `Content-Security-Policy: frame-ancestors *` (+ map, filters, list, detail).
2. Production variable `NEXT_PUBLIC_RAINFOREST_EMBED=on` → redeploy (or deploy the next release) → the popup shows the
   map, CSP `frame-src` includes `https://www.italianrainforest.org`. ~30–45 min including checks.
3. Off again at any time: remove the variable or set `off`, redeploy.

## 10. Time plan (re-estimated)

| Work | Automated (Claude) | Tobia | Charlotte | Technical wait | Parallel with | Blocker for the 1st release |
|---|---|---|---|---|---|---|
| B3 embed switch | done | — | — | — | — | done |
| Old Preview alias | done (manual realign after each deploy, 2 min) | — | — | — | — | — |
| Firewall rule (log) | done; 429 script ready (2 min) | — | check Traffic log + approve 429, 5 min | — | — | no |
| Preview embed off | done | — | — | — | — | — |
| B2 Supabase realign | handover done; REST re-check 5 min | 40–50 min | approval 5 min | — | B4 | **yes** |
| B4 SMTP variables | **done 2026-12-17** (option B) | — | — | — | — | done |
| E2E on Preview | 30 min run + cleanup + report | — | one grouped approval + 2 test inboxes, 15 min | email delivery minutes | — (after B2) | **yes** |
| Production deploy + smoke | 20 min | — | approval 5 min | build 2 min | — | **yes** |
| Domains + DNS | 10 min (attach, checks) | — | registrar 15 min | 5 min – 24 h | — | **yes** (to be on rainmakers.it) |
| Review form switch | done (off) | (≥ 2 h SQL later, to re-enable) | — | — | — | done |
| Embed activation | 15 min | — | 5 min | redeploy 2 min | — | no (after IR go-live) |
| Brevo template 18, plan, webhook, Brevo sync | — | — | 20 min | — | — | no |
| Accessibility (2 alt, 22 labels), sitemap, favicon, CLS | 1.5 h | — | review | — | — | no |
| Next / postcss / zod upgrade | 45 min + regression | — | approval | — | — | no (after the freeze, before or soon after go-live) |
| Legal opinion | — | — | brief the lawyer | lawyer's time | — | to decide (autoplay) |

Critical path for the first release: B2 + B4 (in parallel, ~1 h) → E2E (~45 min) → deploy + smoke (~30 min) → DNS
(~15 min + propagation). **≈ 2.5–3 h of work** (Tobia ~50 min, Charlotte ~45 min spread, the rest automated) plus DNS
propagation — down from the 5–7 h estimate by deferring non-blockers and running B2/B4 in parallel. Earliest sensible
slot: after the Italian Rainforest go-live is stable (17/12 afternoon), so the two launches never overlap.
