# Rainmakers.it — post go-live checklist (persistent)

Started 2026-12-17 from the "MASTER PROMPT COMPLETAMENTO INTEGRALE POST GO-LIVE". **Read this first in a new session**,
then `docs/crm/RAINMAKERS_CRM_IMPLEMENTATION_STATUS.md`. Update the status column after every step.

Legend: ✅ done and verified · 🔄 in progress · ⏳ ready, waits for a person/approval · ⛔ blocked · ⬜ to do (autonomous)

## State of Production (www.rainmakers.it)

- Limited launch since 2026-12-17: forms in e-mail fallback (mailto info@rainmakers.it, APIs 503), reviews form off,
  Italian Rainforest embed off, CRM syncs/welcome/master transfer off, founder video click-to-load.
- DNS (Tophost/Seeweb): `@ A 216.150.1.1`, `www CNAME …vercel-dns-017.com.`; mail records untouched. Rollback values:
  `docs/release/DNS_BACKUP_rainmakers.it_2026-12-17.md` (public records only, no credentials — checked 2026-12-17).
- Release procedure (clean worktree, preflight, `--skip-domain`, smoke, promote, rollback = `vercel promote <previous>`):
  `docs/release/PRODUCTION_RELEASE_PLAN_2026-12-16.md` §8.

Single handover (Charlotte, Tobia, Matteo, legal, final Production authorisation): `docs/release/HANDOVER_2026-12-17.md`.

## Phase table

| # | Item | Status | Owner | Notes / next action | Est. |
|---|---|---|---|---|---|
| 1.1 | HTTPS, canonical www, apex → www, IT/EN | ✅ | Claude | verified at go-live and after each release | — |
| 1.2 | Secrets: none in repo / deploy upload | ✅ | Claude | `.vercelignore` (docs, supabase, archive, assets-src, .env*); DNS backup = public data only | — |
| 1.3 | Firewall rate limit on forms: LOG → 429 | ✅ | Claude | 2026-12-17 applied (config v2); test: 11th POST/min/IP → 429 `X-Vercel-Mitigated: deny`; cron/KPI untouched (401). Rollback `--mode log` | — |
| 1.4 | Credential rotation | ✅ | Claude | 2026-12-17: webhook 2717970 rotated (new secret in Vercel Preview, Brevo bearer auth, URL without secret, old secret refused everywhere, query auth removed from code). IRF webhooks untouched. Tophost/FTP: no credential found in repo/history/docs; Tophost has no API → panel only if an exposure is known | — |
| 2.1 | Legacy WordPress URLs: one 301 hop | ✅ | Claude | 52f8de7: trailing slash in middleware; 48/48 legacy URLs 1 hop | — |
| 2.2 | Generic `/it/news` target for 32 dated posts | ⏳ | Charlotte (editorial approval) | built 2026-12-17 (2f2c6b4): 30 articles under /it/news/archivio + 31 specific 301s behind `NEXT_PUBLIC_WP_ARCHIVE` (on in Preview, off in Production), noindex; issues per article in `content-archive/wordpress/PREPARATION_REPORT.md` (image rights, 23 broken external links, outdated figures). Production = set the switch after approval | 15 min after approval |
| 2.3 | WordPress inventory (32 posts, 34 images) | ✅ | Claude | REST total 32 = 32 dated sitemap URLs (the "33" figure did not reconcile: no 33rd post exists) | — |
| 2.4 | Google Search Console | ⏳ | Charlotte | add Domain property rainmakers.it (TXT google-site-verification already present), submit `https://www.rainmakers.it/sitemap.xml`, use "Change of address" not needed (same domain) | 15 min |
| 3.1 | Share covers IT/EN 1200×630, absolute URLs, OG + Twitter | ✅ | Claude | `public/og/rainmakers-share-{it,en}-v2.jpg`; bump `-vN` on change | — |
| 3.2 | Refresh social caches | ⏳ | Charlotte | Facebook Sharing Debugger "Scrape again" + LinkedIn Post Inspector for /it and /en; WhatsApp caches per chat (new shares only) | 10 min |
| 4 | Supabase B2 | ⛔ | Tobia | no DB admin access here (no DB password / CLI login; service key cannot run DDL). Schema unchanged, 0 rows (backed up). One-file transaction `supabase/realign/B2_EXECUTE_ALL_IN_ONE.sql` with guards, isolated test PASS | 30 min |
| 5 | Forms back on | ⛔ B2 | Claude after B2 + E2E | switch `NEXT_PUBLIC_FORMS` (build-time) in Production | 30 min |
| 6 | Brevo/SMTP/Gocce DOI (template 18) | ⛔ E2E | Claude | 2026-12-17: tpl 5–9 subjects in Italian (= bodies), reply-to info@, tpl 5 Preview link → www; code subjects aligned; tpl 18 checked and inactive; backups in session scratchpad. EN bodies not written (editorial). Free plan 300/day | 1 h |
| 7 | Airtable sync / master transfer | ⛔ E2E | Claude | switches stay off in Production | 1 h |
| 8 | Italian Rainforest embed | ⏳ | user (final approval) | official domain verified (200, frame-ancestors *, no cookies/trackers); Preview on official origin; Production vars prepared (embed=off) | 20 min |
| 9 | Reviews form | ⛔ B2 | Tobia (table) | `reviews` table missing; keep `NEXT_PUBLIC_REVIEWS_FORM` off | 2 h after table |
| 10 | Legal dossier (privacy, cookie, analytics) | ⏳ | legal + user | consolidated dossier; verified IT/EN draft in Preview (b76c00f): controller data, processors, embed, YouTube; 4 items pending legal (retention, transfers), BOZZA kept. Production still shows the old draft until approval | 1 h after answers |
| 11 | Analytics / GA4 / GTM / Meta Pixel | ⏳ | Matteo + legal | plan in `docs/marketing/ANALYTICS_TRACKING_PLAN.md`; Rainmakers brand package in C:\Users\charl\Meta-Marketing-Automation (branch `brand/rainmakers-package`, a51b58a, not pushed; that repo has no commits yet and is being scaffolded by another agent; UTM defaults there differ from the site plan); nothing installed | 1 d dev after legal |
| 12 | 14 real E2E tests | ⏳ | user | needs the 2 authorised QA addresses (`E2E_REAL_TEST_PLAN_2026-12-17.md` §6) + B2 | 2 h |
| 13 | Progressive Production activation (sequence in the master prompt) | ⏳ | user (single final approval) | after 4, 10, 12 | — |

## Release log

| Date | Commit | Preview | Production deployment | Notes |
|---|---|---|---|---|
| 2026-12-17 | a85ba71 | ✅ | dpl_8cDkMa6Uicgt3fJiZnWxQS2EQym1 | go-live (limited launch) |
| 2026-12-17 | 52f8de7 | ❌ build | ❌ dpl_3SfdEKvUc5qfpD4bDKRYgowx2PEc (never promoted) | unanchored `supabase/` in .vercelignore dropped lib/supabase |
| 2026-12-17 | a301c70 | ✅ dpl_CCGEre97vtj3GpbNfn9VLPP132qe | ✅ dpl_aPSmh2j3v7Ha15oCXyYqsLo818yB (promoted; rollback: `vercel promote rainmakers-498turwz5-rainmakers3.vercel.app`) | 51/51 legacy URLs one hop → 200; IT/EN covers live; docs/archive not uploaded (404) |
| 2026-12-17 | 7157226 | ✅ dpl_9aS6FhXoJZbLybL6Teg4AphenYsB (Italian Rainforest embed from the official domain, popup OK IT/EN at 3 viewports) | — (no Production deploy needed: the webhook route is off in Production, the rest is docs) | firewall 429 live in Production |
| 2026-12-17 | c625cf8 | ✅ dpl_GiXcVHHn9M7aRZ1U26chNWwBBCqZ | ✅ dpl_8hTdCn7FzoFABYB7o5WAQSfoDXsm | auto-deploy protocol; rollback rainmakers-bcl69dzw8 |
| 2026-12-17 | b76c00f | Preview | — (gated: legal) | privacy/cookie verified draft |
| 2026-12-17 | 2f2c6b4 | ✅ dpl_3s8CrBk8EMzFYiWixEaX1GhbTeZy | — (Production stays c625cf8: legal draft + archive are gated) | WordPress archive (switch, Preview only) |
