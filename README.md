# Victoria in Cristo

Piattaforma editoriale cristiana italiana. React 19, TypeScript, Vite, React Router, Tailwind e Supabase; rendering pubblico su Node/Express. Contenuti pubblici senza registrazione e CMS mobile con pubblicazione su PostgreSQL.

## Avvio

Node 22.15 o superiore compatibile con le dipendenze installate.

```sh
npm ci
npm run dev
```

Il server Vite serve l’interfaccia durante lo sviluppo. Per verificare anche SEO, sitemap, newsletter e metadati YouTube usa il server completo:

```sh
npm run build
npm start
```

Apri `http://localhost:3000`. Per una dimostrazione isolata senza backend, senza cambiare `.env`:

```sh
npm run build:test
VITE_SUPABASE_PUBLISHABLE_KEY= VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= BUILD_DIR=dist-test npm start
```

La demo è indicata sul sito e non abilita amministratori locali. Per ricreare l’anteprima Gen Z esegui `npm run build:demo`, poi `npm run preview:demo`. La copia della sessione è già pronta e avviata. La pubblicazione richiede Supabase configurato e le migrazioni applicate. Una configurazione presente ma non raggiungibile produce errori espliciti, senza sostituire i contenuti reali con dati dimostrativi.

## Documentazione

- [Audit e piano](docs/AUDIT-AND-PLAN.md)
- [Architettura e modello dati](docs/ARCHITECTURE.md)
- [Design Gen Z e interazioni](docs/DESIGN-GEN-Z.md)
- [Fede in azione e storia personale](docs/FAITH-IN-ACTION.md)
- [Guida amministrativa da smartphone](docs/ADMIN.md)
- [Deployment, migrazioni e rollback](docs/DEPLOYMENT.md)
- [Stato del collegamento Supabase](docs/SUPABASE-CONNECTION.md)
- [Verifiche e limiti](docs/VALIDATION.md)
- [Asset, font e testo biblico](docs/ASSETS-AND-LICENSES.md)

## Test

```sh
npm test
npx playwright install chromium webkit
npm run test:e2e
```

I test SQL usano PostgreSQL locale tramite PGlite. I test del CMS usano un adattatore Supabase di prova su loopback con PostgreSQL; l’autenticazione di quell’adattatore è simulata e non sostituisce un collaudo Supabase Auth/Storage in staging. Nessun test scrive nel database remoto. Non distribuire `tests/support`.

Il deployment richiede il processo Node, non il solo caricamento di `dist/client` su un hosting statico. Nessuna migrazione o pubblicazione in produzione viene eseguita dai comandi build/test.

L’anteprima locale preparata durante la sessione usa una copia isolata in `dist-preview` ed è disponibile su `http://localhost:3000` finché il processo resta attivo. Non è un sito pubblicato.
