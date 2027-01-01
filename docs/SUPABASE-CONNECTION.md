# Collegamento e collaudo Supabase

## Risultato della verifica

Il rapporto `SUPABASE-READINESS.json` contiene soltanto metadati redatti: nessuna chiave, password, URL del progetto o riga del database. La verifica fuori dal sandbox ha rilevato:

- URL HTTPS e chiave pubblica legacy presenti, coerenti tra loro, senza segnaposto evidenti.
- DNS di controllo Supabase risolvibile; hostname del progetto configurato non risolvibile (`ENOTFOUND`). Non è quindi possibile verificare Auth, tabelle, Storage o pubblicazioni reali.
- Sessione amministrativa della CLI non disponibile.
- Credenziali server per backup/operazioni amministrative non configurate nel file corrente.

Il solo errore DNS non dimostra che un progetto sia sospeso, eliminato o configurato con un vecchio URL. Serve verificare il progetto nell’account proprietario. È stato proposto il collegamento Supabase per accedere ai metadati del progetto senza copiare segreti in chat; al momento della verifica non risultava confermato.

## Diagnostica ripetibile

```sh
npm run check:supabase
npm run check:supabase -- --report
```

Il secondo comando salva il rapporto redatto. Il codice di uscita `2` indica che i controlli pubblici non sono ancora superati; `0` indica che le sonde pubbliche hanno risposto. Le sonde usano solo GET e richieste REST con `limit=0`. Non creano account, non scrivono contenuti e non applicano migrazioni.

Anche un esito pubblico positivo non certifica permessi amministrativi, RLS completa, upload, backup o stato delle migrazioni: questi richiedono il successivo collaudo autenticato in staging.

## Credenziali supportate

La configurazione del browser preferisce `VITE_SUPABASE_PUBLISHABLE_KEY`, mantenendo compatibilità con `VITE_SUPABASE_ANON_KEY`. Il server preferisce `SUPABASE_SECRET_KEY`, con compatibilità per `SUPABASE_SERVICE_ROLE_KEY`. Le chiavi segrete non devono avere il prefisso `VITE_`. La build controlla il tipo dei valori destinati al browser e si interrompe se rileva una chiave amministrativa o altre variabili server riservate in quel prefisso. Questo è un controllo contro errori di configurazione, non una verifica crittografica delle chiavi.

Riferimenti ufficiali: [tipi di chiavi Supabase](https://supabase.com/docs/guides/getting-started/api-keys), [migrazione alle nuove chiavi](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys). Se la dashboard conferma uno stato sospeso, seguire la [procedura di ripristino del provider](https://supabase.com/docs/guides/platform/free-project-pausing); nessun ripristino viene eseguito automaticamente dalla diagnostica.

## Passi successivi quando l’account è accessibile

1. Individuare il progetto esistente e verificare stato, URL, credenziali pubbliche e destinazione staging/produzione. Evitare di creare un nuovo progetto o sostituire i dati senza una decisione esplicita.
2. Confrontare tabelle, colonne, policy, trigger e migrazioni reali con il repository, tramite letture amministrative.
3. Verificare backup database e Storage e il loro ripristino in un ambiente separato. Le migrazioni già preparate restano file da revisionare: non sono state applicate al remoto.
4. Stabilire l’account amministrativo dell’autrice senza condividere password o chiavi in chat.
5. Collaudare accesso, conferma email, immagine da galleria, bozza privata, pubblicazione anonima, programmazione, video e revisione. Usare un indirizzo HTTPS di staging per la prova su un iPhone reale; le verifiche WebKit locali non sostituiscono quella prova.
6. Presentare l’ambiente verificato e le modifiche concrete prima di qualsiasi rilascio in produzione.

## Migliorie già completate durante la preparazione

Il modulo di accesso distingue problemi di rete, credenziali errate, email da confermare e limiti di richiesta; mostra l’operazione in corso, impedisce invii duplicati e usa impostazioni adatte alla tastiera e al gestore password iPhone. Un errore nel recupero del profilo non viene trattato automaticamente come un profilo inesistente.
