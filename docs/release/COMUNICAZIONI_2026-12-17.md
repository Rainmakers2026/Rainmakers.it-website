# Comunicazioni pronte da inoltrare — 2026-12-17

Tre messaggi indipendenti. Allegare i file indicati (dal repository `rainmakers-web`). Nessun messaggio contiene
credenziali: se un destinatario ne chiede, non inviarle per email.

---

## 1. Per Tobia — migrazione database (B2)

**Oggetto:** Rainmakers.it — migrazione B2 su Supabase: file pronto, circa 30 minuti

Ciao Tobia,

per riattivare i moduli del sito rainmakers.it serve una migrazione sul database Supabase condiviso (B2). Noi non
abbiamo e non vogliamo accessi amministrativi al database: ti chiediamo di eseguirla tu.

Che cosa fa: aggiunge colonne di tracciamento, indici univoci e vincoli sulle 5 tabelle dei moduli del sito
(85 colonne, 6 indici, 10 vincoli). Non cancella né modifica dati, non tocca policy, permessi, funzioni o trigger. Le
tabelle oggi sono vuote. Tutto avviene in una sola transazione: se un controllo fallisce, non cambia nulla.

Allegati:
- `B2_RUNBOOK_TOBIA.md`: procedura completa (backup, controlli prima e dopo con i risultati attesi, cosa fare per
  ogni messaggio d'errore, rollback);
- `B2_EXECUTE_ALL_IN_ONE.sql`: l'unico file da eseguire nello SQL Editor;
- `2026-12-01_crm_tracking_columns_down.sql` e `2026-12-02_crm_master_transfer_down.sql`: solo per il rollback.

In sintesi:
1. Backup (`pg_dump` delle 5 tabelle e dello schema, comando nel runbook; sul piano Free è obbligatorio).
2. Controlli preliminari P0–P6 (sola lettura).
3. Esecuzione del file unico.
4. Controlli finali Q1–Q7.
5. Rispondi con il modulo di conferma in fondo al runbook (risultati di Q1–Q7, ora di esecuzione, posizione del backup).

L'abbiamo provata in un database isolato (Postgres 16.4): applicazione, seconda esecuzione, rollback e blocco in caso
di email duplicate, 23 controlli su 23 superati.

Due domande: quale piano Supabase usa il progetto (per i backup automatici)? Preferisci eseguire tu anche la pulizia
dei dati di test dopo il collaudo, o ci autorizzi a farla via API?

Grazie!

---

## 2. Per Charlotte — archivio WordPress, Search Console, anteprime social

**Oggetto:** Rainmakers.it — archivio articoli da approvare + Search Console (circa 4 ore in più sessioni)

Ciao Charlotte,

abbiamo preparato i 30 articoli del vecchio sito WordPress sul sito nuovo. Per ora sono visibili solo nella Preview
(https://rainmakers-preview.vercel.app/it/news/archivio), non sono indicizzati e non vanno online finché non li approvi.

Nel documento allegato `ARCHIVIO_WORDPRESS_CHARLOTTE.md` trovi per ogni articolo il link all'anteprima, i problemi
trovati, lo stato dei diritti delle immagini e una nostra proposta (pubblicare, aggiornare o escludere) con le caselle
per la tua decisione. Gli articoli sono divisi per priorità: A (7), B (11), C (12).

Punti principali:
- **Immagini:** su 32 immagini solo una ha la licenza verificata. Otto sono ad alto rischio (ritagli di giornale, GIF,
  loghi e foto di terzi) e vanno sostituite: nel documento ci sono alternative utilizzabili legalmente. Non abbiamo
  pubblicato nessuna immagine sostitutiva.
- **Link esterni rotti (23):** per 4 c'è un nuovo indirizzo ufficiale, per 15 una copia su Internet Archive, 4 vanno
  tolti (appendice `BROKEN_LINKS_REPLACEMENTS.md`). Non li abbiamo ancora cambiati.
- **Search Console:** istruzioni passo per passo per inviare la sitemap https://www.rainmakers.it/sitemap.xml. Se
  Google chiede un record DNS di verifica, giralo a noi senza modificare tu il DNS.
- **Anteprime Facebook e LinkedIn:** come aggiornarle con Sharing Debugger e Post Inspector (circa 10 minuti).
- **Template email in inglese:** oggi le email di benvenuto partono solo in italiano anche a chi si iscrive in inglese.
  Se vuoi, prepara i testi inglesi e li inseriamo noi.

Ci basta il documento con le caselle compilate (anche un articolo alla volta, iniziando dalla priorità A).

Grazie!

---

## 3. Per il referente legale — informative privacy e cookie

**Oggetto:** Rainmakers.it — decisioni privacy/cookie: 17 domande con la nostra proposta

Gentile Avvocato,

il nuovo sito di Rainmakers S.r.l. (www.rainmakers.it) è online dal 17 dicembre 2026. Oggi raccoglie pochissimi dati:
i moduli sono sospesi e le richieste arrivano solo via email a info@rainmakers.it. Per riattivare i moduli e pubblicare
le informative definitive ci servono le sue decisioni.

Allegati:
- `DOSSIER_REFERENTE_LEGALE.md`: il dossier, scritto per un lettore non tecnico. Per ogni domanda (D01–D17) indica la
  situazione attuale, la nostra proposta e le conseguenze pratiche di ogni risposta. In fondo c'è la tabella delle
  risposte da restituire.
- `CRITICITA_INFORMATIVE_PRODUCTION.md`: le possibili criticità del testo oggi pubblicato (C01–C15, con gravità),
  distinguendo le correzioni puramente fattuali da quelle che richiedono la sua valutazione.
- Bozza delle informative, consultabile qui (ambiente di prova, non indicizzato):
  https://rainmakers-preview.vercel.app/it/privacy · https://rainmakers-preview.vercel.app/it/cookie
  (versioni inglesi: /en/privacy, /en/cookie).

Ordine di priorità suggerito:
1. **Per sostituire l'informativa oggi online e togliere la dicitura BOZZA:** D01, D02, D06, D08, D15.
2. **Per riattivare i moduli e la newsletter:** D03, D04, D05, D07, D09, D14, D16, D17.
3. **Per la cookie policy definitiva e la mappa Italian Rainforest:** D10, D11, D12.
4. **Solo per strumenti futuri di analisi o pubblicità (oggi assenti):** D13.

Nessuna parte del testo è stata presentata come validata: la dicitura BOZZA resta finché non riceviamo la sua
approvazione. Restiamo a disposizione per una breve call.

Cordiali saluti,
il team di Rainmakers
