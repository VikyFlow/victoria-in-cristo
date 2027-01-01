import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Compass,
  Leaf,
  HeartHandshake,
  BookOpen,
  Sun,
  Search,
  Plus,
  Play,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ArticleCard } from "../components/ArticleCard";
import { VideoCard } from "../components/VideoCard";
import { GlobalSearch } from "../components/GlobalSearch";
import { NewsletterForm } from "../components/NewsletterForm";
import { ResourceState } from "../components/ResourceState";
import { useResource } from "../hooks/useResource";
import { supabaseService } from "../services/supabaseService";
import { editorialService } from "../services/editorialService";
import {
  homepageDefaults,
  journeys,
  discoverySteps,
} from "../data/siteDefaults";
const icons = [Compass, Search, HeartHandshake, Sun, BookOpen, Leaf];
const questionCards = [
  {
    title: "Perché esisto?",
    category: "Identità e scopo",
    slug: "senso-della-vita",
    image: "/images/forest.jpg",
  },
  {
    title: "Dio esiste davvero?",
    category: "Dio e fede",
    slug: "dio-esiste",
    image: "/images/mountains.jpg",
  },
  {
    title: "Dov’è Dio quando soffro?",
    category: "Dolore e speranza",
    slug: "dolore-e-speranza",
    image: "/images/coast.jpg",
  },
];
export function HomePage() {
  const heroRef = useRef<HTMLElement>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowQuickActions(!entry.isIntersecting),
      { rootMargin: "-80px 0px 0px 0px" },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);
  const resource = useResource(
    async () => {
      const [articles, videos] = await Promise.all([
        supabaseService.getPublishedArticles(),
        supabaseService.getVideos(),
      ]);
      return { articles, videos };
    },
    [],
    "homeContent",
  );
  const settings = useResource(
    () => editorialService.homepage(),
    [],
    "homepage",
  );
  const home = settings.data ?? homepageDefaults;
  const articles = resource.data?.articles ?? [];
  const videos = resource.data?.videos ?? [];
  const orderedArticles = [...articles].sort((a, b) => {
    const ia = home.featuredArticleIds.indexOf(a.id),
      ib = home.featuredArticleIds.indexOf(b.id);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });
  const selectedVideos = home.featuredVideoIds.length
    ? videos.filter((v) => home.featuredVideoIds.includes(v.id))
    : videos.slice(0, 3);
  const sections: Record<string, React.ReactNode> = {
    paths: (
      <section
        className="section wrap journey-section"
        id="trova-il-tuo-percorso"
      >
        <div className="section-top">
          <div>
            <p className="eyebrow section-kicker">
              <span>01</span> Il tuo punto di partenza
            </p>
            <h2 className="section-title">
              Parti da te.
              <br />
              <span className="muted">Scopri di più.</span>
            </h2>
          </div>
          <p className="section-intro">
            Non devi avere tutto chiaro.
            <br />
            Scegli la domanda che ti somiglia.
          </p>
        </div>
        <div className="path-grid">
          {journeys.map((j, i) => {
            const Icon = icons[i];
            return (
              <Link
                key={j.slug}
                className={`path-card path-tone-${i % 3}`}
                to={`/percorsi/${j.slug}`}
              >
                <div className="path-card-top">
                  <Icon size={28} strokeWidth={1.6} />
                  <span>0{i + 1}</span>
                </div>
                <h3>{j.title}</h3>
                <span className="path-card-action">
                  Esplora il percorso <ArrowUpRight size={24} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    ),
    questions: (
      <section className="section questions-section" id="grandi-domande">
        <div className="wrap">
          <div className="section-top">
            <div>
              <p className="eyebrow section-kicker">
                <span>02</span> Qui puoi fare domande
              </p>
              <h2 className="section-title">
                Quelle domande
                <br />
                che non passano.
              </h2>
            </div>
            <Link className="btn secondary" to="/domande">
              Tutte le domande <ArrowUpRight size={21} />
            </Link>
          </div>
          <div className="question-grid">
            {questionCards.map((q, i) => (
              <Link
                className="question-card"
                to={`/percorsi/${q.slug}`}
                key={q.slug}
              >
                <img src={q.image} alt="" loading="lazy" />
                <span className="question-number" aria-hidden="true">
                  0{i + 1}
                </span>
                <div>
                  <small>{q.category}</small>
                  <h3>{q.title}</h3>
                  <span className="question-card-action">
                    Cerchiamo una risposta <ArrowUpRight size={24} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    ),
    articles: (
      <section className="section wrap magazine-section" id="da-leggere">
        <div className="section-top">
          <div>
            <p className="eyebrow section-kicker">
              <span>03</span> Il magazine
            </p>
            <h2 className="section-title">
              Meno scroll.
              <br />
              Più profondità.
            </h2>
          </div>
          <Link className="btn secondary" to="/articoli">
            Tutti gli articoli <ArrowUpRight size={21} />
          </Link>
        </div>
        <ResourceState loading={resource.loading} error={resource.error} />
        {orderedArticles.length > 0 ? (
          <div className="editorial-grid">
            <ArticleCard article={orderedArticles[0]} />
            <div className="article-list">
              {orderedArticles.slice(1, 4).map((a) => (
                <ArticleCard article={a} key={a.id} />
              ))}
            </div>
          </div>
        ) : (
          !resource.loading &&
          !resource.error && (
            <p className="empty-state">
              I nuovi articoli saranno pubblicati qui.
            </p>
          )
        )}
        <Link className="editorial-bottom-link" to="/articoli">
          <span>Una nuova prospettiva inizia da una lettura.</span>
          <span>
            Apri il magazine <ArrowRight size={23} />
          </span>
        </Link>
      </section>
    ),
    jesus: (
      <section className="section jesus-section" id="conosci-gesu">
        <div className="wrap jesus-grid">
          <div className="jesus-intro">
            <p className="eyebrow section-kicker">
              <span>04</span> Al centro, Gesù
            </p>
            <h2>
              Una persona.
              <br />
              <span>
                Un nuovo
                <br />
                inizio.
              </span>
            </h2>
            <p>
              Non una formula da imparare. Una persona da conoscere. Scopri chi
              è Gesù e che cosa significa seguirlo, nella vita vera.
            </p>
            <Link className="btn" to="/scopri-gesu">
              Conosci Gesù <ArrowUpRight size={22} />
            </Link>
            <Link className="jesus-bible-link" to="/bibbia/giovanni/1">
              <BookOpen size={19} /> Oppure inizia dal Vangelo di Giovanni{" "}
              <ArrowRight size={18} />
            </Link>
          </div>
          <div className="discovery-list">
            <p className="discovery-label">
              Il percorso · 7 passi, al tuo ritmo
            </p>
            {discoverySteps.map((step, i) => (
              <Link
                className="lesson-link"
                to={`/scopri-gesu?passo=${i + 1}`}
                key={step}
              >
                <span>0{i + 1}</span>
                <strong>{step}</strong>
                <ArrowUpRight size={23} />
              </Link>
            ))}
          </div>
        </div>
      </section>
    ),
    videos: (
      <section className="section wrap watch-section" id="da-guardare">
        <div className="section-top">
          <div>
            <p className="eyebrow section-kicker">
              <span>05</span> Cambia prospettiva
            </p>
            <h2 className="section-title">
              Premi play.
              <br />
              Vai più a fondo.
            </h2>
          </div>
          <Link className="btn secondary" to="/video">
            Esplora i video <Play size={19} />
          </Link>
        </div>
        <div className="video-grid">
          {selectedVideos.slice(0, 3).map((v) => (
            <VideoCard video={v} key={v.id} />
          ))}
        </div>
        {!videos.length && !resource.loading && (
          <p className="empty-state">La biblioteca video è in preparazione.</p>
        )}
      </section>
    ),
    action: (
      <section className="wrap action-home-section">
        <Link to="/fede-in-azione" className="action-home-band">
          <div className="action-home-visual">
            <img
              src="/images/forest.jpg"
              alt="Un bosco nella luce del mattino"
              loading="lazy"
            />
            <span className="action-home-label">Fede in azione</span>
            <strong>
              La fede
              <br />
              si vive.
              <ArrowUpRight size={65} aria-hidden="true" />
            </strong>
          </div>
          <div className="action-home-copy">
            <p className="eyebrow">Per chi segue Gesù</p>
            <h2>
              Porta la fede
              <br />
              fuori dallo
              <br />
              <em>schermo.</em>
            </h2>
            <p>
              Condividi il Vangelo. Servi le persone. Accompagna chi muove i
              primi passi con Gesù. Risorse bibliche e passi concreti per
              cominciare.
            </p>
            <span className="btn">
              Entra in azione <ArrowUpRight size={22} />
            </span>
          </div>
        </Link>
      </section>
    ),
    newsletter: (
      <section className="newsletter-band" id="restiamo-in-contatto">
        <div className="wrap newsletter-grid">
          <div>
            <p className="eyebrow">Un po’ di spazio per ciò che conta</p>
            <h2>
              Buone notizie.
              <br />
              <span>Nella tua inbox.</span>
            </h2>
            <p className="muted">
              Nuovi articoli, domande sincere e risorse bibliche. Per continuare
              il cammino, anche quando chiudi questa pagina.
            </p>
          </div>
          <div className="newsletter-form-panel">
            <span className="newsletter-symbol" aria-hidden="true">
              <ArrowDown size={44} />
            </span>
            <h3>Restiamo in cammino.</h3>
            <NewsletterForm />
          </div>
        </div>
      </section>
    ),
  };
  return (
    <>
      <section className="campaign-hero" ref={heroRef}>
        <div className="wrap campaign-grid">
          <div className="campaign-copy">
            <p className="eyebrow campaign-eyebrow">
              <span className="status-dot" aria-hidden="true" /> Fede viva.
              Domande senza filtri.
            </p>
            <h1 className="campaign-title">
              {home.title === homepageDefaults.title ? (
                <>
                  <span>Le grandi</span> <span>domande</span>{" "}
                  <span className="title-bridge">meritano</span>{" "}
                  <span className="title-answer">risposte vere.</span>
                </>
              ) : (
                home.title
              )}
            </h1>
            <p className="campaign-description">{home.subtitle}</p>
            <div className="hero-actions">
              <Link className="btn" to="/domande">
                Trova le tue risposte <ArrowUpRight size={22} />
              </Link>
              <Link className="btn secondary" to="/scopri-gesu">
                Scopri Gesù <ArrowRight size={21} />
              </Link>
            </div>
            <p className="campaign-footnote">
              <BookOpen size={17} /> La Bibbia al centro. Le tue domande,
              benvenute.
            </p>
          </div>
          <div className="campaign-visual">
            <figure className="campaign-photo">
              <Link
                to="/percorsi/senso-della-vita"
                className="campaign-photo-anchor"
                aria-label="Esplora il senso della vita"
              >
                <img
                  src={home.image}
                  alt={home.imageAlt}
                  width="700"
                  height="850"
                  fetchPriority="high"
                />
              </Link>
              <figcaption>
                <span>La ricerca è solo l’inizio.</span>
                <strong>
                  C’è di più.
                  <br />
                  Scoprilo.
                </strong>
              </figcaption>
            </figure>
            <Link className="hero-photo-link" to="/percorsi/senso-della-vita">
              <span>
                Non sei qui per caso.<small>Inizia da una domanda.</small>
              </span>
              <ArrowUpRight size={28} />
            </Link>
            <Link className="hero-round-link" to="/scopri-gesu">
              <ArrowUpRight size={29} />
              <span>
                Un nuovo
                <br />
                inizio
              </span>
            </Link>
          </div>
        </div>
        <div className="wrap hero-bottom">
          <span>Uno spazio cristiano. Aperto alla tua ricerca.</span>
          <a href="#trova-il-tuo-percorso">
            C’è un punto da cui partire <ArrowDown size={18} />
          </a>
        </div>
      </section>
      <nav className="belief-strip" aria-label="Esplora la fede">
        <Link to="/domande">
          Domande vere <Plus aria-hidden="true" size={22} />
        </Link>
        <Link to="/percorsi">
          Fede nella vita <Plus aria-hidden="true" size={22} />
        </Link>
        <Link to="/scopri-gesu">
          Gesù al centro <Plus aria-hidden="true" size={22} />
        </Link>
      </nav>
      <section className="search-band">
        <div className="wrap search-band-inner">
          <div>
            <p className="eyebrow">Nessuna domanda è fuori posto</p>
            <h2>
              Cosa ti
              <br />
              porta qui?
            </h2>
          </div>
          <div className="search-discovery">
            <GlobalSearch />
            <div className="search-suggestions">
              <span>Puoi iniziare da:</span>
              {["Dio esiste?", "Perché esisto?", "Come pregare?"].map((q) => (
                <Link
                  key={q}
                  to={`/ricerca?q=${encodeURIComponent(q.replace("?", ""))}`}
                >
                  {q}
                  <ArrowUpRight size={15} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
      {settings.error && (
        <div className="wrap">
          <ResourceState error={settings.error} />
        </div>
      )}
      {home.sections
        .filter((s) => s.enabled)
        .map((s) => (
          <div key={s.id}>{sections[s.id]}</div>
        ))}
      <nav
        className="mobile-action-bar"
        hidden={!showQuickActions}
        aria-label="Azioni rapide"
      >
        <Link to="/domande">
          <Search size={20} />
          Trova risposte
        </Link>
        <Link to="/scopri-gesu">
          Scopri Gesù
          <ArrowUpRight size={20} />
        </Link>
      </nav>
    </>
  );
}
