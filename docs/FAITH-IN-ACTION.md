# Fede in azione

La sezione principale «Testimonianze» è sostituita da **Fede in azione**, dedicata al credente: condividere il Vangelo, testimoniare con coraggio, servire e accompagnare chi inizia a seguire Gesù. La storia personale resta in **Chi sono**, all’indirizzo `/la-mia-storia`, con i testi esistenti conservati.

## Esperienza pubblica

- Menu e footer: «Fede in azione» → `/fede-in-azione`.
- Homepage: il riquadro personale è sostituito da «Porta la fede fuori dallo schermo», con tutta la scheda collegata alla nuova sezione.
- Pagina dedicata: introduzione per chi segue Gesù e quattro guide pratiche, ciascuna con riferimenti biblici e un passo da fare oggi.
- Dettaglio: `/fede-in-azione/:slug`; il pulsante finale ritorna alle azioni pratiche.
- Vecchia raccolta `/testimonianze`: redirect 301 alla nuova sezione. Il vecchio link della storia dell’autrice rimanda a `/la-mia-storia`. Le altre storie storiche non vengono cancellate.

## CMS e dati

Le nuove guide hanno `kind=action` nella tabella editoriale esistente e si amministrano da **Fede in azione** nella dashboard. La testimonianza personale rimane separata in **Storie e pagina Chi sono**. Le normali policy per pubblicato/bozza/archiviato restano attive; la vista `faith_actions` usa la sicurezza delle righe sottostanti.

Il precedente identificativo homepage `testimonies` viene convertito in `action` in lettura e salvataggio, mantenendo visibilità e posizione. Nessun contenuto personale viene riutilizzato come guida operativa.

La migrazione additiva `supabase/migrations/202612310003_faith_in_action.sql` amplia il tipo ammesso e aggiunge i redirect. Il file opzionale `supabase/seed-faith-in-action.sql` contiene quattro guide originali da revisionare prima della pubblicazione; non sovrascrive slug esistenti. Entrambi sono stati verificati su PostgreSQL locale e non applicati alla produzione.

La demo offline include le guide tramite il generatore degli starter. La versione configurata continua a leggere dal database e non sostituisce un errore del backend con i contenuti demo.

## Verifica

Build completata; sei test Node/PostgreSQL passati, incluse la visibilità delle guide e la conservazione della storia personale. 37 test browser passati su desktop, tablet e iPhone, comprese accessibilità, navigazione della nuova sezione e pubblicazione di una guida dal CMS; due esclusioni riguardano la barra rapida riservata agli smartphone. Nessuna modifica applicata al database remoto.
