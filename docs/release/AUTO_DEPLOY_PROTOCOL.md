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
cd C:/Users/charl/rm-release-<sha> && node scripts/release/production-preflight.mjs --sha <sha>
npx vercel deploy --prod --skip-domain --build-env RM_BUILD_COMMIT=<sha> --scope rainmakers3 --yes
# 10. smoke test the candidate URL (IT/EN pages 200, X-Rm-Build, redirects, OG, forms still mailto + API 503)
# 11. promote
npx vercel promote <candidate-url> --scope rainmakers3 --yes
# 12–13. www (local DNS cache may be stale: --resolve www.rainmakers.it:443:216.150.16.193 --ssl-no-revoke)
curl -sI https://www.rainmakers.it/it | grep -i x-rm-build
# rollback if anything is wrong
npx vercel promote <previous-production-url> --scope rainmakers3 --yes
git worktree remove --force C:/Users/charl/rm-release-<sha>
```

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
