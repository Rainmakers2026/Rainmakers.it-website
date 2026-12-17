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
| 1.4 | Credential rotation | ⏳ | user approval | Preview Brevo webhook 2717970 carries its secret in the URL → rotate to bearer auth (route ready, HANDOVER §6); nothing else exposed | 5 min |
| 2.1 | Legacy WordPress URLs: one 301 hop | ✅ | Claude | 52f8de7: trailing slash in middleware; 48/48 legacy URLs 1 hop | — |
| 2.2 | Generic `/it/news` target for 32 dated posts | ⏳ | Charlotte (editorial) | `content-archive/wordpress/MIGRATION_PLAN.md`: priorities A7/B11/C12/D2, URL mapping, removal plan | 1–2 d + 1 d dev |
| 2.3 | WordPress inventory (32 posts, 34 images) | ✅ | Claude | REST total 32 = 32 dated sitemap URLs (the "33" figure did not reconcile: no 33rd post exists) | — |
| 2.4 | Google Search Console | ⏳ | Charlotte | add Domain property rainmakers.it (TXT google-site-verification already present), submit `https://www.rainmakers.it/sitemap.xml`, use "Change of address" not needed (same domain) | 15 min |
| 3.1 | Share covers IT/EN 1200×630, absolute URLs, OG + Twitter | ✅ | Claude | `public/og/rainmakers-share-{it,en}-v2.jpg`; bump `-vN` on change | — |
| 3.2 | Refresh social caches | ⏳ | Charlotte | Facebook Sharing Debugger "Scrape again" + LinkedIn Post Inspector for /it and /en; WhatsApp caches per chat (new shares only) | 10 min |
| 4 | Supabase B2 | ⛔ | Tobia | still not applied (verify 2026-12-17); isolated PGlite dry run PASS (`scripts/supabase/realign-isolated-test.mjs`); procedure HANDOVER_2026-12-17 §2 | 1 h |
| 5 | Forms back on | ⛔ B2 | Claude after B2 + E2E | switch `NEXT_PUBLIC_FORMS` (build-time) in Production | 30 min |
| 6 | Brevo/SMTP/Gocce DOI (template 18) | ⛔ E2E | Claude + Charlotte | read-only check 2026-12-17: domain rainmakers.it authenticated, sender info@ active, tpl 18 inactive (ok), tpl 5 subject "." (fix), tpl 6–9 EN subject, Free plan 300/day; webhook route accepts bearer | 1 h |
| 7 | Airtable sync / master transfer | ⛔ E2E | Claude | switches stay off in Production | 1 h |
| 8 | Italian Rainforest embed | ⏳ | user (final approval) | official domain verified (200, frame-ancestors *, no cookies/trackers); Preview on official origin; Production vars prepared (embed=off) | 20 min |
| 9 | Reviews form | ⛔ B2 | Tobia (table) | `reviews` table missing; keep `NEXT_PUBLIC_REVIEWS_FORM` off | 2 h after table |
| 10 | Legal dossier (privacy, cookie, analytics) | ⏳ | legal contact | `docs/legal/DOSSIER_LEGALE_2026-12-17.md`; URGENT: live privacy/cookie pages show BOZZA + 14 placeholders | 1 h after answers |
| 11 | Analytics / GA4 / GTM / Meta Pixel | ⏳ | Matteo + legal | `docs/marketing/ANALYTICS_TRACKING_PLAN.md` (Consent Mode v2, events, UTM, Matteo steps); nothing installed | 1 d dev after legal |
| 12 | 14 real E2E tests | ⏳ | user | needs the 2 authorised QA addresses (`E2E_REAL_TEST_PLAN_2026-12-17.md` §6) + B2 | 2 h |
| 13 | Progressive Production activation (sequence in the master prompt) | ⏳ | user (single final approval) | after 4, 10, 12 | — |

## Release log

| Date | Commit | Preview | Production deployment | Notes |
|---|---|---|---|---|
| 2026-12-17 | a85ba71 | ✅ | dpl_8cDkMa6Uicgt3fJiZnWxQS2EQym1 | go-live (limited launch) |
| 2026-12-17 | 52f8de7 | ❌ build | ❌ dpl_3SfdEKvUc5qfpD4bDKRYgowx2PEc (never promoted) | unanchored `supabase/` in .vercelignore dropped lib/supabase |
| 2026-12-17 | a301c70 | ✅ dpl_CCGEre97vtj3GpbNfn9VLPP132qe | ✅ dpl_aPSmh2j3v7Ha15oCXyYqsLo818yB (promoted; rollback: `vercel promote rainmakers-498turwz5-rainmakers3.vercel.app`) | 51/51 legacy URLs one hop → 200; IT/EN covers live; docs/archive not uploaded (404) |
| 2026-12-17 | 7157226 | ✅ dpl_9aS6FhXoJZbLybL6Teg4AphenYsB (Italian Rainforest embed from the official domain, popup OK IT/EN at 3 viewports) | — (no Production deploy needed: the webhook route is off in Production, the rest is docs) | firewall 429 live in Production |
