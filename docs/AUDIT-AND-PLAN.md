# Victoria in Cristo — audit e piano

## Stato iniziale

React 19, React Router 7, TypeScript, Vite 6, Tailwind 3. Supabase Auth/Postgres/Storage già integrati; nessun server di rendering o API applicativa. Nove tabelle nella migrazione iniziale, articoli e utenti collegati a Supabase, contenuti pubblici in parte su mock/localStorage. Bibbia Riveduta in JSON e XML locale, note e progressi preservati. Video importati da script e workflow. Nessun test automatico iniziale.

## Problemi individuati

- Blog, articolo, homepage, video e newsletter non condividono la fonte dati del CMS.
- Editor non attende caricamento prima del redirect; salvataggi ignorano gli errori.
- Autenticazione locale con password in chiaro e utenti dimostrativi.
- RLS users ricorsiva; aggiornamento del ruolo dal proprio profilo consente escalation.
- HTML pubblicato senza sanitizzazione; upload non validati e fallback con URL temporanei.
- Nessun SSR, sitemap dinamica, 404 reale; palette scura e quattro font.
- Dashboard mostra segnaposto per molte funzioni.

## Architettura e fasi

1. Mantenere stack, utenti, UUID, URL storici e dataset biblico. Nessuna cancellazione o migrazione automatica in produzione.
2. Design system avorio/petrolio, Lora/Inter, navigazione accessibile e homepage editoriale.
3. Unificare letture e scritture attraverso Supabase, mostrando errori veri e demo esplicita solo senza configurazione.
4. CMS mobile, editor visuale sanitizzato, upload persistenti, revisioni, data pubblicazione e autosalvataggio bozza. Gestione contenuti e homepage su DB.
5. Migrazione additiva separata: nuove entità, RLS corretta, revisioni, audit, storage e vincoli. Revisione SQL e backup prima dell’applicazione autorizzata.
6. Metadati, rendering pubblico e sitemap al runtime; test di sicurezza e build.
7. Documentare deployment, backup, rollback e dipendenze esterne.

## Riferimenti consultati

- https://exploregod.com/ : accessi orientati alle domande e ai percorsi del visitatore.
- https://www.desiringgod.org/articles : risorse editoriali, ricerca e organizzazione tematica.
- https://bibleproject.com/ : apprendimento progressivo e collegamenti tra temi e libri.
- https://www.gotquestions.org/ : domande con URL individuali e archivio.
  Il sito www.victoriaincristo.com non era accessibile tramite lo strumento di consultazione. Nessun testo o asset copiato dai riferimenti.

## Limiti dell’audit

Schema locale esaminato; lo schema e le policy effettivi del database remoto non sono ancora verificati. Non sono state lette o stampate credenziali .env. Diritti della specifica edizione Riveduta del dataset da documentare prima del rilascio; la sola denominazione non prova la licenza.
