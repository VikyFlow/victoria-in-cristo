# Amministrare da iPhone

## Accesso

Apri il sito da Safari e scegli «Area riservata» nel footer. Accedi con un account Supabase al quale è stato assegnato il ruolo admin. La registrazione normale crea soltanto utenti. Il primo amministratore deve essere assegnato dall’operatore nel database, dopo aver verificato l’account; non esistono credenziali dimostrative di amministrazione.

## Articoli

1. Dashboard → «Scrivi un articolo».
2. Inserisci titolo, descrizione SEO e categoria. Lo slug si genera dal titolo finché non lo modifichi manualmente.
3. Scrivi nell’editor visuale; la barra offre titoli H2, grassetto, corsivo, elenchi, citazioni bibliche, link, immagini e video YouTube.
4. Carica la copertina dalla galleria e descrivila nel testo alternativo. Sono accettati JPEG, PNG e WebP fino a 8 MB; HEIC deve essere esportato in un formato supportato.
5. Aggiungi versetto, applicazione pratica e preghiera se pertinenti.
6. «Salva bozza» mantiene il testo privato. Le bozze con titolo valido si salvano automaticamente dopo 12 secondi senza modifiche. Un avviso conferma il salvataggio effettivo; un errore non viene trattato come successo. Il browser avvisa prima di chiudere una pagina con modifiche non salvate; la navigazione interna richiede comunque attenzione all’avviso di salvataggio.
7. «Anteprima» mostra il contenuto senza pubblicarlo. «Pubblica / programma» rende pubblico il contenuto ora, oppure alla data futura indicata. L’ora è quella locale del dispositivo.
8. «Archivia» ritira il contenuto senza cancellarlo. Puoi riportarlo in bozza o ripubblicarlo.
9. «Carica versioni precedenti» permette di recuperare una versione in bozza; il recupero va salvato per diventare persistente.

Il tempo di lettura viene calcolato automaticamente. Il cambio dello slug crea un redirect dall’indirizzo precedente. Pubblicazione e modifica non richiedono un nuovo deployment.

## Video

Video → «Aggiungi video da YouTube». Incolla un URL `youtube.com/watch`, `youtu.be` o `youtube.com/shorts`. «Recupera titolo e canale» richiede il server completo attivo e una sessione admin; titolo, canale e copertina sono recuperati tramite oEmbed, mentre durata e descrizione complete richiedono la chiave YouTube opzionale. Tutti i campi restano modificabili manualmente.

Seleziona «Originale» soltanto per contenuti del tuo ministero e «Consigliato» per altri ministeri. Puoi assegnare categoria, tag, predicatore, playlist e riflessione personale. Solo lo stato pubblicato rende il video visibile nella biblioteca. Il sito incorpora il lettore ufficiale dopo il consenso del visitatore, senza scaricare o ripubblicare il video.

## Fede in azione, domande e percorsi

«Fede in azione» raccoglie guide per condividere il Vangelo, testimoniare con coraggio, servire e accompagnare nuovi credenti. Dal CMS puoi creare, modificare, salvare in bozza, pubblicare o archiviare queste guide come gli altri contenuti. La pagina «Chi sono» resta distinta: la sua testimonianza si modifica in «Storie e pagina Chi sono». Inserisci introduzione, approfondimento, riferimenti alle Scritture e gli ID delle risorse correlate (visibili nei relativi URL amministrativi). Il percorso «Scopri Gesù» usa sette contenuti `path` con slug `scopri-gesu-1` fino a `scopri-gesu-7`. Lo starter SQL include testi originali da revisionare editorialmente. La testimonianza con slug `la-mia-storia` aggiorna anche la pagina «Chi sono»; i testi originari restano disponibili come fallback e nel repository.

## Homepage

Modifica titolo, sottotitolo, fotografia e testo alternativo. Seleziona articoli/video in evidenza. Attiva le sezioni con la casella e modifica l’ordine con le frecce. Premi «Salva homepage»: il caricamento della sola fotografia non conferma automaticamente le impostazioni.

## Altre sezioni

- Categorie e tag: aggiunta e rinomina, con aggiornamento degli articoli associati.
- Libreria: upload immagini e copia dell’URL per i contenuti. Gli asset del bucket sono pubblici; non caricare materiale riservato anche se l’articolo è in bozza.
- Utenti: assegnazione dei ruoli ad altri account; non puoi toglierti da sola l’accesso mentre operi.
- Newsletter: elenco iscritti, esportazione CSV e disiscrizione amministrativa. Il salvataggio dell’iscrizione è implementato; gli invii periodici richiedono un provider e un flusso di cancellazione da configurare prima di inviare email.
- Impostazioni: titolare, email privacy, informativa e link social verificati. Non inserire segreti: queste informazioni sono pubbliche.
- SEO e redirect: crea reindirizzamenti da vecchi a nuovi percorsi del sito. Evita catene e cicli.

Il lettore biblico conserva navigazione, dimensione del testo, temi, evidenziazioni, preferiti ed esportazioni già presenti. I dati di lettura locali appartengono al browser/dispositivo: non sono ancora sincronizzati automaticamente tra dispositivi.
