# Architettura

## Stack mantenuto

React e React Router gestiscono sito e CMS. Vite crea due bundle: `dist/client` e `dist/server`. Express usa lo stesso albero di route React per il rendering delle pagine pubbliche. I dati pubblici vengono precaricati con chiave per route, serializzati con escaping e riutilizzati nell’idratazione. Le credenziali Supabase lato browser sono esclusivamente pubbliche; tutte le scritture CMS sono autorizzate dalle policy RLS di PostgreSQL.

Il processo Node usa un client Supabase anonimo per SSR e sitemap: nessuna sessione amministrativa può contaminare la cache o il rendering pubblico. Il client con service role serve esclusivamente l’endpoint newsletter. Risposte HTML e API dinamiche non hanno cache condivisa. La pubblicazione di un articolo non richiede build o deployment: le nuove richieste consultano il database. Le pagine già aperte si aggiornano ricaricandole o tornando alla route.

## Modello dati

| Entità                                                 | Implementazione e relazioni                                                                                                                                      |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Users / Roles                                          | `users`, collegamento tramite ID a Supabase Auth; ruoli `user` e `admin`, funzione amministrativa dedicata per modificarli                                       |
| Authors                                                | vista `authors` dei nomi editoriali pubblici; `author_id` storico mantenuto e `author_name` gestibile senza esporre email                                        |
| Articles                                               | `articles`, slug univoco, autore, categoria e tag compatibili con il vecchio modello                                                                             |
| ArticleVersions                                        | snapshot JSONB in `article_versions`, FK articolo, indice per cronologia, accesso admin                                                                          |
| Categories / Tags                                      | tabelle univoche per nome e slug, junction `article_categories` / `article_tags`, trigger di sincronizzazione dei campi storici                                  |
| Videos                                                 | `videos`, ID YouTube, provenienza originale/consigliata, canale, predicatore, playlist, riflessione, riferimenti ad articoli e stato                             |
| VideoChannels / VideoPlaylists                         | viste indicizzabili sulle informazioni video, senza duplicare i nomi già presenti                                                                                |
| Questions / Testimonials / ReadingPlans / FaithActions | viste con `security_invoker` di `editorial_entries`, discriminante `kind` (incluso `action`), slug univoco per tipo                                              |
| LearningPaths                                          | tabella storica `learning_paths` conservata; nuovi percorsi editoriali in `editorial_entries` con `kind=path`                                                    |
| BibleReferences                                        | `bible_references` con FK ad articolo oppure contenuto, capitolo/versetti validati; riferimenti liberi delle schede conservati nell’array `references`           |
| Bible                                                  | libri, versetti e stato utente Supabase storici conservati; lettore usa il dataset locale già presente e conserva preferiti/evidenziazioni locali                |
| MediaAssets                                            | bucket Supabase `images` e vista metadati `media_assets`, 8 MB, JPEG/PNG/WebP; immagine caricata immediatamente pubblica, contenuto bozza protetto separatamente |
| HomepageSections                                       | `site_settings` chiave `homepage`, sezioni JSON ordinate/attive, articoli e video selezionati; vista `homepage_sections`                                         |
| NewsletterSubscribers                                  | iscrizioni persistenti, consenso obbligatorio per nuove righe, lettura admin, inserimento solo dal server                                                        |
| SiteSettings                                           | solo chiavi pubbliche `homepage` e `general`; nessun segreto, password o chiave API                                                                              |
| Redirects                                              | percorsi locali univoci e risposte 301 server; cambio slug articolo registrato automaticamente                                                                   |
| AuditLogs                                              | trigger su contenuti, utenti e impostazioni; lettura admin, nessuna scrittura diretta dal browser                                                                |

Le viste evitano tabelle duplicate per entità con lo stesso ciclo editoriale. Gli array di ID correlati preservano l’API del prototipo; le FK forti sono usate per revisioni, tassonomie e riferimenti biblici. Gli ID correlati in array non hanno FK: riferimenti a contenuti mancanti vengono ignorati dal rendering.

## Pubblicazione e sicurezza

Gli stati sono `draft`, `published`, `archived`. Un articolo `published` con data futura resta invisibile al pubblico fino a `published_at <= now()`, senza un job di pubblicazione. Le policy coprono anche le richieste REST dirette. Revisioni e audit non sono leggibili dal pubblico. Nessun login locale con password in chiaro; gli utenti locali precedenti non vengono cancellati, ma non autorizzano più operazioni.

HTML sanitizzato con allowlist condivisa tra browser e server, senza script, gestori eventi, SVG, CSS arbitrario o iframe liberi. I video nel corpo sono link YouTube riconosciuti e trasformati in lettori con consenso. Upload limitati lato client e bucket. Express applica CSP con nonce, intestazioni Helmet, validazione, limite corpo richieste e rate limit sulle API. Supabase Auth mantiene la gestione delle password e i limiti di autenticazione.

La libreria e la ricerca filtrano lato client i contenuti caricati. Per archivi superiori al limite REST del progetto Supabase occorre estendere la paginazione lato database; l’indice full text italiano è già previsto. Non è stato eseguito un benchmark di carico.

## URL

`/articoli`, `/articoli/:slug`, `/domande/:slug`, `/video/:id`, `/testimonianze/:slug`, `/percorsi/:slug`, `/piani-lettura/:slug`, `/scopri-gesu`, `/bibbia/:libro/:capitolo/:versetto`. `/blog`, `/faq` e `/inizia-da-qui` hanno redirect 301 nel server e compatibilità nella navigazione client. Le route precedenti non sono eliminate.

La navigazione principale usa «Fede in azione» (`/fede-in-azione`), dedicata al credente e distinta dalla storia personale in `/la-mia-storia`. Le guide hanno `kind=action` e la vista `faith_actions` eredita le stesse policy di pubblicazione. La migrazione 003 amplia il vincolo senza convertire o cancellare testimonianze esistenti. Il precedente ID homepage `testimonies` viene normalizzato in `action`, conservando ordine e visibilità; il vecchio URL della raccolta ha un redirect 301.
