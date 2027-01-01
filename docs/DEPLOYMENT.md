# Deployment, migrazioni e rollback

## Stato della consegna

Nessuna modifica pubblicata e nessuna migrazione eseguita sul database remoto. La verifica in sola lettura dei quattro endpoint REST principali non ha raggiunto il Supabase configurato in `.env`, anche fuori dal sandbox. Non sono state stampate chiavi o righe private. Occorre ripristinare la raggiungibilità del progetto e confrontare lo schema reale con quello atteso prima del rilascio.

## Procedura in staging

1. Esegui backup del database e degli oggetti Storage, verifica che siano ripristinabili e conserva anche la versione del codice/lockfile precedente. Non eseguire script di reset, `db push` automatici o un nuovo schema completo su un progetto esistente.
2. Verifica le tabelle/policy attuali. `supabase/migration.sql` descrive lo schema originario: serve solo per un ambiente nuovo; **non rieseguirlo** sul database esistente.
3. Applica una sola volta, in ordine e in transazione, `supabase/migrations/202612310001_editorial_platform.sql` , `202612310002_integrity_and_taxonomy.sql` e `202612310003_faith_in_action.sql`. Le migrazioni aggiungono schema e sostituiscono le policy vulnerabili senza cancellare righe. Le nuove check `NOT VALID` mantengono le righe storiche ma controllano tutte le nuove scritture. Le migrazioni sono versionate, non pensate per essere rieseguite senza un registro delle applicazioni.
4. Valuta lo starter facoltativo `supabase/seed-editorial.sql`: aggiunge tre domande, sette passi evangelistici e la testimonianza esistente. Non sovrascrive slug già presenti; i testi vanno revisionati dall’autrice. Lo starter non inserisce testimonianze inventate. Il file opzionale `supabase/seed-faith-in-action.sql` aggiunge quattro guide originali per il credente, senza modificare la testimonianza dell’autrice. Il file opzionale `supabase/seed-reading-plan.sql` aggiunge il piano originale «Sette giorni per conoscere Gesù», senza sovrascrivere uno slug esistente.
5. Verifica Supabase Auth: indirizzi di redirect, conferma email, limiti richieste e mail SMTP. Crea o verifica l’account dell’autrice e assegna il primo ruolo amministrativo nel SQL Editor dopo verifica dell’identità. Le promozioni successive passano dalla funzione `admin_set_role`.
6. Verifica Storage `images`: bucket pubblico, JPEG/PNG/WebP, 8 MB, lettura pubblica e scritture solo admin. Eventuali vecchie policy Storage più permissive, non presenti nel repository, vanno esaminate esplicitamente.
7. Copia soltanto i valori pubblici `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (oppure la chiave legacy `VITE_SUPABASE_ANON_KEY`) nella configurazione di build. Mai usare una service role in variabili `VITE_`.
8. Compila `general` dal CMS: contatti del titolare, informativa privacy completa e social verificati. Verifica la licenza del dataset biblico 1990 prima della pubblicazione. Configura un servizio di invio e cancellazione email prima di attivare campagne newsletter.
9. Esegui build/test, poi il collaudo reale in staging: login/conferma email, upload dalla galleria iPhone, articolo pubblicato visibile in una sessione anonima, bozze/futuri non leggibili via REST, ripristino revisioni, video consigliati/originali, sitemap e redirect.
10. Presenta staging e backup verificato per l’approvazione finale. Solo dopo l’approvazione effettua il cambio produzione.

## Processo server

```sh
npm ci
npm run build
NODE_ENV=production npm start
```

Il server legge `.env` se presente; in hosting usa variabili d’ambiente gestite dal servizio. `SITE_URL` deve essere l’origine canonica HTTPS. `HOST=0.0.0.0` serve nei container/servizi che richiedono ascolto su tutte le interfacce; il default è loopback. `TRUST_PROXY=1` solo con un singolo reverse proxy fidato, per evitare di falsare l’identità IP nel rate limiting. Il proxy termina TLS e inoltra al processo Node; non deve memorizzare HTML/API con sessioni. `dist/client/assets` può avere cache immutabile.

Il processo Node richiede `dist/client`, `dist/server`, `public/data/bibleRiveduta.json`, `server.mjs` e dipendenze runtime. Non caricare `.env`, file XML sorgente, test e backup nel percorso statico. Il server espone come statici soltanto i file della build client.

`SUPABASE_SECRET_KEY` (o la chiave legacy `SUPABASE_SERVICE_ROLE_KEY`) è opzionale per il sito ma necessario per raccogliere nuove iscrizioni dall’endpoint newsletter con rate limiting. Senza chiave, il servizio risponde 503 e l’interfaccia mostra un errore, senza simulare un’iscrizione. `YOUTUBE_API_KEY` è opzionale: oEmbed resta disponibile senza chiave; durata/descrizione complete hanno bisogno della YouTube Data API.

La build non modifica il database e la pubblicazione editoriale non ricompila il sito. Il workflow YouTube preesistente, conservato, aggiorna soltanto il file di importazione storico e non pubblica automaticamente nuove righe nel CMS; il nuovo flusso editoriale è dal pannello Video.

## Backup

Usa gli strumenti del provider Supabase per backup database e, separatamente, una copia degli oggetti del bucket `images`. Il solo dump SQL non contiene i binari Storage. Conserva backup cifrati con accesso ristretto e una durata di conservazione decisa dal titolare. Verifica periodicamente il ripristino in un progetto isolato, inclusi utenti Auth, ruoli, versioni, iscritti e collegamenti agli asset.

`scripts/backup-database.sh <directory>` crea un dump con `pg_dump` dalla variabile `DATABASE_URL`; richiede PostgreSQL client e non viene eseguito automaticamente. Le credenziali non vengono stampate. Preferisci il processo di backup gestito quando include correttamente i dati Auth del progetto.

## Rollback

Le transazioni SQL annullano una migrazione fallita. Dopo una migrazione riuscita, il rollback ordinario consiste nel rilasciare il precedente artefatto applicativo mantenendo le nuove tabelle e i dati: non eliminare revisioni, asset, utenti o iscritti. Non ripristinare le vecchie policy di ruolo vulnerabili. Se il codice precedente richiede API incompatibili con le nuove policy, applica una correzione in avanti oppure ripristina un backup in un progetto separato e verifica il traffico prima dello switch.

Per errori editoriali usa versioni e archiviazione. Un ripristino integrale in produzione può perdere le scritture intervenute dopo il backup e richiede una decisione esplicita, una finestra di manutenzione e una copia delle nuove scritture.
