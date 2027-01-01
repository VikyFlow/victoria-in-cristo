# Verifiche e limiti

## Verifiche eseguite

Tredici test Node/PostgreSQL e 38 test browser passano nell’ultima verifica, inclusa la nuova sezione Fede in azione. Due combinazioni desktop/tablet sono escluse perché riguardano la barra rapida riservata agli smartphone. Nessuna scrittura remota. Sono verificate tutte le destinazioni interne della homepage, le schede intere, i sette passi su Gesù, il piano di lettura, la navigazione dei riferimenti biblici, menu/focus e la comparsa della barra rapida dopo l’hero. I 38 riferimenti dello starter sono stati controllati contro il dataset dei libri e dei capitoli esistente.

La verifica della configurazione distingue chiavi pubbliche e segreti, supporta i nuovi nomi delle chiavi e conserva la compatibilità con quelli precedenti. Il login distingue credenziali errate, conferma email, limiti di richiesta e servizio irraggiungibile; il test browser verifica anche il blocco degli invii duplicati. La diagnostica remota del 2 gennaio 2027 rileva un errore DNS del progetto configurato, mentre il dominio di controllo si risolve. Il report senza credenziali è in `SUPABASE-READINESS.json`; le istruzioni sono in `SUPABASE-CONNECTION.md`.

- Build TypeScript, bundle client e rendering server.
- Migrazioni dello schema storico in PostgreSQL locale PGlite: conservazione dei dati, policy non ricorsive, rifiuto della promozione autonoma, admin autorizzato, invisibilità di bozze/futuri, revisioni, audit, redirect, tassonomie, creazione profili e seed ripetibile.
- Test della sanitizzazione contro script, attributi evento, URL eseguibili, SVG e iframe arbitrari; indice con ancore deterministiche.
- Browser Chromium desktop/tablet e WebKit iPhone: navigazione mobile, ricerca globale, filtri articoli, contenuto SSR, lettura biblica, 404, redirect, sitemap, protezione admin, consenso video e assenza di overflow nelle pagine provate.
- CMS WebKit iPhone contro PostgreSQL locale: autenticazione di prova, creazione/pubblicazione, presenza immediata nel rendering pubblico, persistenza dopo reload, ritiro in bozza, elenco versioni e creazione video da URL.
- Controllo npm dopo aggiornamenti compatibili: nessuna vulnerabilità segnalata al momento della verifica.
- Controlli automatici di accessibilità WCAG A/AA sulle route principali; risultati finali registrati dall’esecuzione Playwright. I controlli automatici non certificano la conformità completa, che richiede anche verifica manuale con tastiera, VoiceOver e dispositivi reali.

## Collaudi esterni ancora necessari

Il Supabase remoto configurato non è stato raggiungibile. Non sono stati verificati direttamente schema/policy remoti, sessioni reali, SMTP, reset password, conferma email, upload reale Storage, limiti del piano, backup del provider o ripristino remoto. I test locali non sostituiscono queste prove in staging.

Le credenziali degli utenti esistenti non vengono migrate o cancellate. I vecchi utenti solo-localStorage non possono più autenticarsi con password in chiaro; gli utenti Supabase continuano a usare Auth. I dati di lettura conservati localmente restano sul dispositivo e non hanno ancora sincronizzazione trasversale automatica.

La newsletter salva iscritti e permette l’esportazione/disiscrizione amministrativa; il servizio di invio periodico, double opt-in e link di cancellazione delle campagne devono essere integrati con il provider prima dell’uso editoriale. Nessuna email reale è stata inviata nei test. Il modulo contatti che simulava un invio è stato eliminato.

L’archivio usa filtri e paginazione client sui risultati disponibili. Per archivi superiori al limite REST Supabase occorre paginazione/ricerca lato database. Non sono stati misurati Core Web Vitals su rete mobile reale o eseguiti test di carico.

L’autorizzazione del dataset Riveduta 1990, l’informativa privacy completa e i link social ufficiali restano da verificare/completare dal titolare prima del rilascio. Nessuna modifica è stata pubblicata in produzione.
