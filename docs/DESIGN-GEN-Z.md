# Direzione visiva Gen Z

Il secondo restyling risponde alla richiesta di un’identità più orientata alla comunicazione e alla scoperta: titoli sans serif grandi, gerarchie nette, testo breve, pulsanti evidenti e accenti lime naturali sul petrolio e sull’avorio. Inter è la famiglia principale; Lora resta per lettura e accenti tipografici. I font sono già locali.

La superficie pubblica ha un livello dedicato in `src/styles/marketing.css`; lettore biblico e strumenti amministrativi conservano le proprie funzioni. La homepage continua a leggere titolo, descrizione, fotografia, selezioni e ordine sezioni dal CMS.

## Interazioni

- Hero: due CTA principali, immagine collegata al percorso, scheda fotografica e bollino collegati a destinazioni reali.
- Ricerca: form funzionante, suggerimenti cliccabili e risultati tra articoli, video, domande e Bibbia.
- Percorsi, domande, articoli e video: ogni scheda è un unico link intero, senza link annidati.
- Testimonianza: tutta la scheda apre la storia dell’autrice.
- Scopri Gesù: sette passi navigabili, riferimenti biblici con apertura al capitolo/versetto e ritorno al percorso.
- Mobile: menu con chiusura tramite Escape e ripristino del focus; barra rapida dopo l’hero, per non coprire le CTA iniziali.
- Interazioni da tastiera, focus visibile, aree touch e preferenze di movimento ridotto conservate.

## Anteprima senza backend

Le sezioni prima vuote della demo usano ora lo starter editoriale originale: tre domande, sette passi, testimonianza dell’autrice e un piano di lettura. `src/data/demoEditorial.json` viene generato dai file SQL con `node scripts/export-demo-editorial.mjs`, senza collegarsi a Supabase. Non viene usato come fallback quando un backend configurato fallisce; il sito configurato continua a leggere soltanto il database.

Il piano facoltativo per il CMS è in `supabase/seed-reading-plan.sql`; deve essere applicato in staging solo dopo la revisione editoriale, come gli altri seed. Nessun contenuto viene pubblicato o migrato automaticamente.

La demo non simula autenticazione o invio newsletter. Quelle operazioni richiedono i servizi configurati. Non sono stati aggiunti contatori, recensioni, testimonianze o numeri di utenti inventati.

## Verifica finale

33 test browser passati su desktop, tablet e iPhone/WebKit, con due esclusioni per un’interazione riservata agli smartphone. Quattro test Node/PostgreSQL passati. Nessuna violazione segnalata dai controlli automatici WCAG A/AA sulle pagine provate. Build TypeScript, client e server completata. Tutte le destinazioni interne della homepage rispondono correttamente e i 38 riferimenti biblici dello starter puntano a libri/capitoli presenti.

L’anteprima aggiornata è una build isolata in `dist-preview-genz`, avviabile con `npm run build:demo` e `npm run preview:demo`; il Supabase remoto resta da collegare/collaudare come descritto nella documentazione di deployment.
