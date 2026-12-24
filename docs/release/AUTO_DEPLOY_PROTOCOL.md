# Auto-deploy protocol Preview + Production (permanent since 2026-12-17)

User decision of 2026-12-17 ("PROTOCOLLO PERMANENTE AUTO-DEPLOY PREVIEW + PRODUCTION"). It replaces the previous
Preview-only mode. Summary in `CLAUDE.md` → "Auto-deploy protocol".

## Commands (same validated commit for both environments)

```bash
# 3. checks
npm run typecheck && npm run lint && npm test && npm run build
# 5–7. Preview
git push origin preview/rainmakers                      # Vercel builds the Preview
npx vercel alias set <preview-deployment-url> rainmakers-preview-rainmakers3.vercel.app --scope rainmakers3
npm run -s preview:verify -- --all --commit <sha>
# 8. rollback target = the current Production deployment
MSYS_NO_PATHCONV=1 npx vercel api "/v6/deployments?projectId=prj_5uJR8Lq9RhhNYf41lHJ5eDroe5lg&target=production&limit=3" --scope rainmakers3
# 9. candidate from a clean worktree (never `vercel link --yes`, never upload .env.local)
git worktree add --detach C:/Users/charl/rm-release-<sha> <sha>
mkdir C:/Users/charl/rm-release-<sha>/.vercel && cp .vercel/project.json C:/Users/charl/rm-release-<sha>/.vercel/
#    the wrapper runs the preflight itself and refuses (exit 1, no candidate) on any FAIL — never chain the preflight
#    with a raw Vercel command (incident 2026-12-17, see below); --dry-run prints the commands only
cd C:/Users/charl/rm-release-<sha> && node scripts/release/deploy-production.mjs --sha <sha>
# 10. smoke test the candidate URL (IT/EN pages 200, X-Rm-Build, redirects, OG, forms still mailto + API 503)
# 11. promote: refused unless the URL is the gated candidate (preflight PASS, < 24 h), READY, production,
#     same commit, and /it + /en answer 200 with X-Rm-Build = sha
node scripts/release/promote-production.mjs --url <candidate-url>
# 12–13. www (local DNS cache may be stale: --resolve www.rainmakers.it:443:216.150.16.193 --ssl-no-revoke)
curl -sI https://www.rainmakers.it/it | grep -i x-rm-build
# rollback if anything is wrong (fast path, no preflight: only a READY production deployment of the project)
node scripts/release/promote-production.mjs --rollback <previous-production-url>
git worktree remove --force C:/Users/charl/rm-release-<sha>
```

## Incidente 2026-12-17 e controllo bloccante

**Cosa è successo.** Durante il rilascio di c625cf8 un agente ha eseguito in una sola riga di shell
`node scripts/release/production-preflight.mjs --sha <sha> ; npx vercel deploy --prod --skip-domain …`. Il separatore
`;` esegue il secondo comando qualunque sia l'esito del primo: il preflight è FALLITO (in Production era impostata
`NEXT_PUBLIC_RAINFOREST_EMBED`, che deve restare assente) ma il candidato Production
`dpl_2dCu11UDDQ29bpfsPNDu5Xe69B9D` è stato comunque costruito. Non è mai stato promosso; il sito non è stato toccato.

**Causa radice.** Il vincolo "deploy solo dopo un preflight superato" era solo una convenzione scritta: nessun
meccanismo tecnico legava il deploy (o la promozione) all'esito del preflight.

**Controllo bloccante (da ora l'unico percorso supportato).**

| Pezzo | File | Cosa garantisce |
|---|---|---|
| Wrapper deploy | `scripts/release/deploy-production.mjs` (`npm run release:prod -- --sha <sha>`) | rifiuta se HEAD ≠ sha o il worktree ha file modificati/non tracciati; esegue il preflight come processo figlio e, se l'exit code non è 0, si ferma (exit 1) senza creare candidati; solo dopo esegue `vercel deploy --prod --skip-domain --build-env RM_BUILD_COMMIT=<sha> --scope rainmakers3 --yes` e registra sha, ora del preflight e URL del candidato in `.vercel/release-gate.json` del checkout principale (git-ignored) |
| Wrapper promote | `scripts/release/promote-production.mjs --url <candidato>` (`npm run release:promote`) | rifiuta se l'URL non è il candidato registrato con preflight PASS (max 24 h, non già promosso), se il deployment non è READY / target production / progetto rainmakers.it / stesso commit, o se `/it` e `/en` non rispondono 200 con `X-Rm-Build` = sha |
| Rollback | `scripts/release/promote-production.mjs --rollback <url>` | percorso rapido senza preflight: basta un deployment Production READY del progetto |
| Hook Claude Code | `.claude/settings.json` → `scripts/release/hooks/guard-vercel-prod.mjs` (PreToolUse, Bash e PowerShell) | blocca (exit 2) ogni comando che contiene `vercel … --prod`, `--target production`, `vercel promote / rollback / redeploy` o `vercel alias … rainmakers.it`, anche dentro catene `;` / `&&` / `\|\|` / `\|` o `bash -c "…"`, salvo i segmenti che invocano i wrapper |
| Preflight | `scripts/release/production-preflight.mjs` | exit 1 su qualsiasi FAIL (contratto con il wrapper); non suggerisce più comandi Vercel diretti |
| Test | `scripts/release/test-release-gate.mjs` (`npm run test:release`, incluso in `npm test`) | decisioni dell'hook (casi bloccati e consentiti), parsing argomenti, guardie dei wrapper in dry-run su un repository temporaneo |

Note: l'hook vale per le sessioni Claude Code (anche gli agenti); una persona al terminale può ancora usare la CLI
Vercel, ma la procedura documentata passa solo dai wrapper. Se un messaggio di commit o un testo contiene quelle parole,
l'hook lo blocca per prudenza: scriverlo in un file e usare `git commit -F`.

## Gates never opened by auto-deploy

Supabase B2 and DB migrations · forms (Gocce, Join, Lead, Community, Contact) · reviews · Italian Rainforest embed in
Production · Brevo / e-mail sending · CRM syncs · webhooks and cron · privacy and consent changes needing legal approval
(the BOZZA notice stays) · tracking / Meta Pixel · unapproved archive articles · credentials and permissions.
The Production firewall rule stays in 429 mode. No DNS / SSL / Italian Rainforest changes.

## Deployment log

| Date | Commit | Preview deployment | Production deployment | Rollback target | Result |
|---|---|---|---|---|---|
| 2026-12-17 | a85ba71 | — | dpl_8cDkMa6Uicgt3fJiZnWxQS2EQym1 | — | go-live (limited launch) |
| 2026-12-17 | a301c70 | dpl_CCGEre97vtj3GpbNfn9VLPP132qe | dpl_aPSmh2j3v7Ha15oCXyYqsLo818yB | rainmakers-498turwz5 (a85ba71) | ok |
| 2026-12-17 | c625cf8 | dpl_GiXcVHHn9M7aRZ1U26chNWwBBCqZ | dpl_8hTdCn7FzoFABYB7o5WAQSfoDXsm | rainmakers-bcl69dzw8 (a301c70) | ok — first run of the protocol (webhook bearer-only, Italian welcome subjects, B2 bundle, docs); candidate dpl_2dCu11UDDQ29bpfsPNDu5Xe69B9D discarded (built before the preflight passed, never promoted) |
| 2026-12-17 | b76c00f | (see checklist) | — not promoted: privacy/cookie draft is a gated change (legal approval) | — | Preview only |
| 2026-12-17 | 3cde8d7 | dpl_AXVfwUr3jh8f8uF9ARuXWbCFgosC | — not deployed: owner instruction (2026-12-17 evening) “no new Production release without explicit approval” | — | Preview only; legal draft now behind NEXT_PUBLIC_LEGAL_DRAFT (off in Production), release gate, map fallback |
| 2026-12-21 | 6757130 | dpl_DR1EuTehoVyMg2aDtE2jJJmaXQcV | — not deployed (explicit approval required) | — | Preview only: map phone height min(620px, 70dvh) after the IRF redesign went live; irf-embed-ready received from www (0.5–1.6 s) |
| 2026-12-21 | f2ccf6c | dpl_C6xJvCxrZ8RXkchVXAurU1PxVMBD | — not deployed (explicit approval required; Production keeps its AIRTABLE_KPI_VIEW_ID override) | — | Preview only: ecosystem figures from the IRF PUBLIC view viwWiCyBD2YCQ2VPk; page shows 1123 organisations / 975 in Italy, source airtable |
| 2026-12-21 | 335b756 | dpl_4JWXAMBGc9JcNYMJyQnJpCXZw79w | dpl_6n3vP4ZRXhuYZTiUZwuCmRDsC9zJ | rainmakers-bcl69dzw8 (c625cf8, dpl_8hTdCn7FzoFABYB7o5WAQSfoDXsm) | ok — explicit owner approval; Production env AIRTABLE_KPI_VIEW_ID removed (default IRF PUBLIC view); www serves 1123 / 975 from airtable; legal text identical to c625cf8; archive 404, map off, forms 503, firewall 429 from the 9th POST |
| 2026-12-21 | 85085b7 | (Preview build of the log commit) | dpl_ELPsZ3R4WJFM3WvEmKHtQHgTaQir | rainmakers-9waiqal5n (335b756, dpl_6n3vP4ZRXhuYZTiUZwuCmRDsC9zJ) | ok — explicit owner approval: published legal pages with factual corrections only (C01 C02 C05 C07 C11 C12 C13), BOZZA kept; placeholders 14 → 2 kinds (retention, non-EU safeguards); legal pages noindex; 1123 / 975; archive 404; forms 503; firewall 429 |
| 2026-12-21 | 9550c78 | dpl_Bo1DAKumDQt2KjxwDLTNHrSkxqpd | dpl_6cuxEBun76yXaLqvK2PBDC2ErbZH | rainmakers-c81ntgt3f (85085b7, dpl_ELPsZ3R4WJFM3WvEmKHtQHgTaQir) | ok — explicit approval (Charlotte): Google Search Console verification tag on every page; bilingual welcome subjects in code (welcome sending off in Production); 1123 / 975; legal pages noindex; archive 404; forms 503; firewall 429 |
| 2026-12-22 | ff9f45a | dpl_CxQN8rDaEVmVxc1TQdVaBQYo8NLy | dpl_2rDMXbQVcQHCeZhWWH1fGmsL8vXE | rainmakers-50xjkeh5q (9550c78, dpl_6cuxEBun76yXaLqvK2PBDC2ErbZH) | ok — explicit approval (Charlotte): WordPress archive on in Production (25 articles indexable, in the sitemap, one 301 per article; 5 excluded → /it/news; no WP image served); legal, forms (503), map unchanged; firewall 429 |
| 2026-12-22 | 2891a0a | dpl_AoWigvrLXw9RARKK961ciENd2vp2 | dpl_7brSGHUWLCLmbns8hcdAZUy48Kkd | rainmakers-covafyvn7 (ff9f45a, dpl_2rDMXbQVcQHCeZhWWH1fGmsL8vXE) | ok — explicit approval (Charlotte): Italian Rainforest launch article (IT + EN) replaces the "Anteprima" card, live IRF PUBLIC figures; EN /news article redirect fix; Gocce notice subject; CRM exits code (switches absent in Production); forms 503, legal/map unchanged; firewall 429 after 8 POSTs |
| 2026-12-22 | f591506 | dpl_6CtATN4EzU59aefE7f1Yu1j3FWnf | dpl_4YZBhLZH8ANPRZb5ati2JKueGKck | rainmakers-kpy0m6l5k (2891a0a, dpl_7brSGHUWLCLmbns8hcdAZUy48Kkd) | ok — explicit approval (Charlotte): published NEWS articles (IT + EN) in the sitemap; /news still noindex; forms 503, firewall 429 |
| 2026-12-22 | ba932a5 | dpl_HaJW3WApeixZs6mHUzF3YqGqpzFY | dpl_98BorFeYm1UBCzsVkvygxVEXm9S3 | rainmakers-7rnurzbmy (f591506, dpl_4YZBhLZH8ANPRZb5ati2JKueGKck) | ok — explicit approval (Charlotte): News page without placeholder cards and empty filters, /news indexable and in the sitemap; forms 503, firewall 429 |
| 2026-12-22 | d290556 | dpl_HW45cfCKMJ3BUH2qQ8kb8u6BT5e3 | dpl_8YrxX9VWB9JcZmQ97m2YYsuXJpDx | rainmakers-pz5uzqt9p (ba932a5, dpl_98BorFeYm1UBCzsVkvygxVEXm9S3) | ok — explicit approval (Charlotte): Giveback popup without the placeholder "Il progetto" section (Imprenditori anonimi); forms 503, firewall 429 |
| 2026-12-22 | 94fed3d | dpl_3HhNaXjeYyDvkHTWPAstaNEdafQa | dpl_GwriUi7YUeNgzSxeLNuGiPVuJ9nL | rainmakers-d26y2efkg (d290556, dpl_8YrxX9VWB9JcZmQ97m2YYsuXJpDx) | ok — explicit approval (Charlotte): archive article Impresa x Impresa, 2 parked-domain links → Wayback copy 2020; forms 503, firewall 429 |
| 2026-12-22 | 03315cd | dpl_3eLBdLh2Kg99AbeeD1ATBvEtk12J | dpl_4je6L2D9Nod617msZoXQoqNtwX5d | rainmakers-5bho3k822 (94fed3d, dpl_GwriUi7YUeNgzSxeLNuGiPVuJ9nL) | ok — explicit approval (Charlotte): archive article Venture acceleration, Synapsees link (HTTP 500) → Wayback copy 2019; forms 503, firewall 429 |
| 2026-12-22 | 712fd74 | dpl_BL4SsxH2kC1rbfmX6P5nqJ4Se7DB | dpl_25Mc7ZT32PuKQsfTaqcr8Syu4We5 | rainmakers-2wbnwp3dz (03315cd, dpl_4je6L2D9Nod617msZoXQoqNtwX5d) | ok — explicit approval (Charlotte): IT link-preview title + image (home hero), newsletter fallback text without direct subscription; forms 503, firewall 429 |
| 2026-12-22 | 162d284 | dpl_8AWvLBg162PN9M2KJ4vdiM6c1EAa | dpl_767vg2pPRbtb2D6nSZnY8Jr441mb | rainmakers-6c4t8f0z1 (712fd74, dpl_25Mc7ZT32PuKQsfTaqcr8Syu4We5) | ok — explicit approval (Charlotte): EN link-preview title + home hero image; forms 503, firewall 429 |
| 2026-12-23 | 2583848 | dpl_7Nz9q1WC1KLa4YoBEWkpCYdLxJEP | dpl_nc6yTtSn4cZqPyQJVdTjxhqjdy9s | rainmakers-oc9uaucbz (162d284, dpl_767vg2pPRbtb2D6nSZnY8Jr441mb) | ok — explicit approval (Charlotte): tribe descriptions (Gellify, Startup Wise Guys, Airlite, WAMI) + Airlite/WAMI cards with portfolio logos; Imprenditori Anonimi description (IT team text, EN translation) + website; forms 503, firewall 429 |
| 2026-12-23 | 5392831 | dpl_CZETrQEdkWSyuQemcs5Jxn2B6KeL | dpl_6GjHuzkhGjzmMq9YWySX1JqmdWDm | rainmakers-1pw9lrhgd (2583848, dpl_nc6yTtSn4cZqPyQJVdTjxhqjdy9s) | ok — explicit approval (Charlotte): tribe cards Fornace and BidToTrip without website link; BidToTrip description in the past tense; forms 503, firewall 429 |
| 2026-12-23 | 13de10e | dpl_GspyDMW4y8VbYRonArB3j2j64jfD | dpl_8miTuMANKVBpUkZJGyoap5vpgady | rainmakers-916sexlds (5392831, dpl_6GjHuzkhGjzmMq9YWySX1JqmdWDm) | ok — explicit approval (Charlotte): advisory cards Agos, Confindustria Veneto, Confindustria Verona, Electrolux with official websites; forms 503, firewall 429 |
| 2026-12-23 | d6178b4 | dpl_65BdV1UrWyT87SpqMPDdZ8UL8Fbo | dpl_vQp8GCfpChBWSEZ1dw1nWZ1viQLy | rainmakers-l3jex8qgf (13de10e, dpl_8miTuMANKVBpUkZJGyoap5vpgady) | ok — explicit approval (Charlotte): advisory card Innovatec (official logo + innovatec.it; BAN TN stays hidden); robots index,follow on home; forms 503, firewall 429 |
| 2026-12-23 | 930d24a | dpl_C9x9mPxTBPH4dyi3JE37mdjJkK93 | dpl_AJ23Xn1gYHqtiTZiuofjyyC4DRL2 | rainmakers-kiiud5a35 (d6178b4, dpl_vQp8GCfpChBWSEZ1dw1nWZ1viQLy) | ok — explicit approval (Charlotte): SEO audit fixes (301 /en/category + /en/tag → /en/news, NewsArticle JSON-LD on 27 articles, home lastmod 2026-12-23, /favicon.ico); robots index,follow; forms 503, firewall 429 |
| 2026-12-24 | 531bf88 | dpl_ALzDcdSsSBcbwncZKEmg65RzGEFk | dpl_4GnggSKHkqDpioEfQN8TBdHr6egm | rainmakers-6jqx9di9i (930d24a, dpl_AJ23Xn1gYHqtiTZiuofjyyC4DRL2) | ok — explicit approval (Charlotte): dead links removed (Sano e Sazio, Chi Odia Paga, UniCredit Start Lab; cards kept without link); robots index,follow; forms 503, firewall 429 |
| 2026-12-24 | 8303930 | dpl_EwEKWjRDgEwofQC1Un4QxER61JSv (0e7339a; 8303930 adds only the logs) | dpl_EGJeXcDZfhT42FUTvXMZpC5jpb73 | rainmakers-jtqx2k9lf (531bf88, dpl_4GnggSKHkqDpioEfQN8TBdHr6egm) | ok — explicit approval (Charlotte): archive article chiodiapaga.it link → Wayback copy of 01/12/2021; robots index,follow; forms 503, firewall 429 |
