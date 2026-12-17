# rainmakers.it — DNS snapshot before the Vercel go-live (2026-12-17)

Public records resolved before the change (Google DNS + authoritative Seeweb). Not a full zone export (only the Seeweb
panel can export it): take a screenshot / export of the Seeweb DNS page too before editing.

Authoritative: `ns1.th.seeweb.it`, `ns2.th.seeweb.it` · SOA `ns1.th.seeweb.it. hostmaster.seeweb.it.` serial
`2026120802` (refresh 86400, retry 7200, expire 2592000, min 14400).

| Name | Type | Value | TTL | Change at go-live |
|---|---|---|---|---|
| `@` | A | `46.105.248.129` (Apache) | 14400 | **replace** with `216.150.1.1` |
| `www` | A | `46.105.248.129` (Apache) | 14400 | **delete**, then CNAME `45be5bb2764dfd98.vercel-dns-017.com.` |
| `*` (wildcard) | A | `46.105.248.129` | 21600 | keep (serves `webmail`, `autodiscover` and any other name) |
| `mail` | CNAME | `m-ra.th.seeweb.it.` | 14400 | keep |
| `ftp` | CNAME | `w-10.th.seeweb.it.` | 14400 | keep |
| `@` | MX | `1 ASPMX.L.GOOGLE.COM.` · `5 ALT1.ASPMX.L.GOOGLE.COM.` · `5 ALT2.ASPMX.L.GOOGLE.COM.` · `10 ALT3.ASPMX.L.GOOGLE.COM.` · `10 ALT4.ASPMX.L.GOOGLE.COM.` | — | keep |
| `@` | TXT | `v=spf1 include:_spf.google.com ~all` | — | keep |
| `@` | TXT | `brevo-code:985328bd9446ba9ca410f7ed11d745a9` | — | keep |
| `@` | TXT | `google-site-verification=SyabPjRKBTjElSspwOhZ_Jui2w0MEZq4rOZacGR94Z4` | — | keep |
| `_dmarc` | TXT | `v=DMARC1; p=quarantine; rua=mailto:admin@rainmakers.it; ruf=mailto:admin@rainmakers.it; fo=1; adkim=s; aspf=s;` | 21600 | keep |
| `google._domainkey` | TXT | `v=DKIM1; k=rsa; p=MIIBIjANBgkq…IDAQAB` (Google Workspace DKIM) | 21600 | keep |
| `brevo1._domainkey` | CNAME | `b1.rainmakers-it.dkim.brevo.com.` | 21600 | keep |
| `brevo2._domainkey` | CNAME | `b2.rainmakers-it.dkim.brevo.com.` | 21600 | keep |

No e-mail service depends on `@` / `www` A records: mail is Google Workspace (MX), Brevo signs with its own DKIM
CNAMEs, `webmail` / `autodiscover` resolve through the wildcard, `mail` / `ftp` are CNAMEs to Seeweb.

Rollback: `@` A back to `46.105.248.129`; delete the `www` CNAME and recreate `www` A `46.105.248.129` (the Apache
hosting stays active). Propagation follows the TTL (up to 4 h for resolvers that cached the old 14400 s records).
