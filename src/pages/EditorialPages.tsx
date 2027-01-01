import { BibleReferenceLink } from "../components/BibleReferenceLink";
import { bibleService } from "../services/bibleService";
import { searchBible } from "../services/bibleSearch";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { editorialService } from "../services/editorialService";
import { supabaseService } from "../services/supabaseService";
import { supabase, isBackendConfigured } from "../lib/supabaseClient";
import { useResource } from "../hooks/useResource";
import { journeys, discoverySteps } from "../data/siteDefaults";
import { ArticleCard } from "../components/ArticleCard";
import { VideoCard } from "../components/VideoCard";
import { GlobalSearch } from "../components/GlobalSearch";
import { ResourceState } from "../components/ResourceState";
import { NotFoundPage } from "./NotFoundPage";
import { sanitizeHtml } from "../lib/sanitize";
import type { EditorialEntry } from "../types/content";
const routes = {
  action: "/fede-in-azione",
  question: "/domande",
  testimony: "/testimonianze",
  path: "/percorsi",
  "reading-plan": "/piani-lettura",
};
export function EditorialPage({ kind }: { kind: EditorialEntry["kind"] }) {
  const { slug } = useParams();
  const {
    data = [],
    loading,
    error,
  } = useResource(
    () => editorialService.entries(kind),
    [kind],
    `entries:${kind}`,
  );
  const entry = data.find((e) => e.slug === slug);
  const { data: related } = useResource(async () => {
    if (!slug) return { articles: [], videos: [] };
    const [articles, videos] = await Promise.all([
      supabaseService.getPublishedArticles(),
      supabaseService.getVideos(),
    ]);
    return { articles, videos };
  }, [slug]);
  const titles = {
    action: ["La fede si vive. Il Vangelo si condivide.", "Fede in azione"],
    question: ["Domande sincere. Risposte bibliche.", "Le grandi domande"],
    testimony: ["Storie di un incontro.", "Testimonianze"],
    path: ["Un passo alla volta.", "Percorsi di crescita"],
    "reading-plan": ["La Parola, ogni giorno.", "Piani di lettura"],
  };
  if (slug && !loading && !error && !entry) return <NotFoundPage />;
  return (
    <section className="wrap section">
      <nav className="breadcrumb" aria-label="Percorso">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={routes[kind]}>{titles[kind][1]}</Link>
        {entry && (
          <>
            <span>/</span>
            <span>{entry.title}</span>
          </>
        )}
      </nav>
      <p className="eyebrow">{titles[kind][1]}</p>
      <h1 className="hero-title max-w-4xl">
        {entry?.title || titles[kind][0]}
      </h1>
      <ResourceState loading={loading} error={error} />
      {entry ? (
        <div>
          <p className="text-lg leading-8 muted max-w-3xl mb-9">
            {entry.summary}
          </p>
          <div
            className="content-prose max-w-3xl text-lg editorial-body"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(entry.content) }}
          />
          {entry.references.length > 0 && (
            <aside className="admin-panel max-w-3xl mt-8">
              <p className="eyebrow mb-3">Riferimenti biblici</p>
              {entry.references.map((r) => (
                <BibleReferenceLink reference={r} key={r} />
              ))}
              <Link className="text-link underline" to="/bibbia">
                Leggi i brani nella Bibbia
              </Link>
            </aside>
          )}
          {related && (
            <>
              <div className="grid md:grid-cols-3 gap-6 mt-10">
                {related.articles
                  .filter((a) => entry.articleIds.includes(a.id))
                  .map((a) => (
                    <ArticleCard article={a} key={a.id} />
                  ))}
              </div>
              <div className="grid md:grid-cols-3 gap-6 mt-10">
                {related.videos
                  .filter((v) => entry.videoIds.includes(v.id))
                  .map((v) => (
                    <VideoCard video={v} key={v.id} />
                  ))}
              </div>
            </>
          )}
          <Link
            className="btn mt-8"
            to={kind === "action" ? "/fede-in-azione" : "/scopri-gesu"}
          >
            {kind === "action"
              ? "Scegli il tuo prossimo passo"
              : "Continua a conoscere Gesù"}{" "}
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <>
          <p className="muted leading-7 mb-8 max-w-2xl">
            {kind === "question"
              ? "C’è spazio anche per le tue domande. Esplora la prospettiva della Bibbia su Dio, la vita e la fede in Gesù."
              : "Risorse per conoscere Gesù e crescere insieme, attraverso la Parola e la vita di ogni giorno."}
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            {data
              .filter(
                (e) => kind !== "path" || !e.slug.startsWith("scopri-gesu-"),
              )
              .map((e) => (
                <Link
                  className="admin-panel resource-tile"
                  key={e.id}
                  to={`${routes[kind]}/${e.slug}`}
                >
                  <h2 className="text-2xl mb-3">{e.title}</h2>
                  <p className="text-sm muted leading-7">{e.summary}</p>
                  <span className="text-link mt-4">
                    Approfondisci <ArrowRight size={15} />
                  </span>
                </Link>
              ))}
          </div>
          {kind === "path" && (
            <div className="path-grid mt-8">
              {journeys.map((j) => (
                <Link
                  className="path-card"
                  to={`/percorsi/${j.slug}`}
                  key={j.slug}
                >
                  <span>{j.title}</span>
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          )}
          {!data.length && !loading && !error && (
            <p className="empty-state">
              I contenuti di questa sezione sono in preparazione.
            </p>
          )}
        </>
      )}
    </section>
  );
}
export function JourneyPage() {
  const { slug } = useParams();
  const journey = journeys.find((j) => j.slug === slug);
  const { data, loading, error } = useResource(
    async () => {
      const [articles, entries] = await Promise.all([
        supabaseService.getPublishedArticles(),
        editorialService.entries("path"),
      ]);
      return { articles, entries };
    },
    [slug],
    `journey:${slug}`,
  );
  const entry = data?.entries.find((e) => e.slug === slug);
  if (!journey) return <EditorialPage kind="path" />;
  const articles =
    data?.articles.filter((a) =>
      `${a.title} ${a.category} ${a.tags.join(" ")}`
        .toLowerCase()
        .includes(journey.query.toLowerCase()),
    ) ?? [];
  return (
    <section className="wrap section">
      <p className="eyebrow">Il tuo punto di partenza</p>
      <h1 className="hero-title max-w-4xl">{entry?.title || journey.title}</h1>
      <p className="muted text-lg leading-8 max-w-2xl mb-8">
        {entry?.summary || journey.description}
      </p>
      <ResourceState loading={loading} error={error} />
      {entry && (
        <div
          className="content-prose max-w-3xl mb-10"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(entry.content) }}
        />
      )}
      <div className="flex gap-3 mb-10">
        <Link
          className="btn"
          to={
            slug === "iniziare-la-bibbia"
              ? "/bibbia/giovanni/1"
              : "/scopri-gesu"
          }
        >
          {slug === "iniziare-la-bibbia"
            ? "Apri il Vangelo di Giovanni"
            : "Scopri Gesù"}
          <ArrowRight size={16} />
        </Link>
        <Link className="btn secondary" to="/domande">
          Esplora le domande
        </Link>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {articles.map((a) => (
          <ArticleCard article={a} key={a.id} />
        ))}
      </div>
    </section>
  );
}
export function DiscoverJesusPage() {
  const [params] = useSearchParams();
  const raw = Number(params.get("passo") || 1);
  const step = raw >= 1 && raw <= 7 ? Math.floor(raw) : 1;
  const {
    data = [],
    loading,
    error,
  } = useResource(() => editorialService.entries("path"), [], "entries:path");
  const current = data.find((e) => e.slug === `scopri-gesu-${step}`);
  return (
    <section className="wrap section">
      <p className="eyebrow">Scopri Gesù · Un percorso in sette passi</p>
      <h1 className="hero-title">
        Un incontro che
        <br />
        <em>cambia il cammino.</em>
      </h1>
      <div className="grid md:grid-cols-[270px_1fr] gap-10 mt-10">
        <nav aria-label="Passi del percorso" className="admin-nav">
          {discoverySteps.map((s, i) => (
            <Link
              className={step === i + 1 ? "active" : ""}
              key={s}
              to={`/scopri-gesu?passo=${i + 1}`}
            >
              0{i + 1} · {s}
            </Link>
          ))}
        </nav>
        <div className="admin-panel">
          <p className="eyebrow mb-5">Passo {step} di 7</p>
          <h2 className="section-title mb-6">
            {current?.title || discoverySteps[step - 1]}
          </h2>
          <ResourceState loading={loading} error={error} />
          {current ? (
            <>
              <p className="muted mb-6 leading-7">{current.summary}</p>
              <div
                className="content-prose"
                dangerouslySetInnerHTML={{
                  __html: sanitizeHtml(current.content),
                }}
              />
              {current.references.map((r) => (
                <BibleReferenceLink reference={r} key={r} />
              ))}
            </>
          ) : (
            !loading &&
            !error && (
              <p className="muted leading-7">
                Questo approfondimento è in preparazione. Puoi iniziare a
                conoscere Gesù leggendo il Vangelo di Giovanni.
              </p>
            )
          )}
          <Link className="text-link underline mt-6" to="/bibbia/giovanni/1">
            Leggi il Vangelo di Giovanni
          </Link>
          <div className="flex gap-4 mt-8">
            {step > 1 && (
              <Link
                className="btn secondary"
                to={`/scopri-gesu?passo=${step - 1}`}
              >
                Indietro
              </Link>
            )}
            {step < 7 ? (
              <Link className="btn" to={`/scopri-gesu?passo=${step + 1}`}>
                Prossimo passo <ArrowRight size={15} />
              </Link>
            ) : (
              <Link className="btn" to="/percorsi">
                Continua il cammino
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
export function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get("q") || "").trim().toLowerCase();
  const { data, loading, error } = useResource(
    async () => {
      const [articles, videos, entries, dataset] = await Promise.all([
        supabaseService.getPublishedArticles(),
        supabaseService.getVideos(),
        editorialService.entries(),
        q
          ? bibleService.loadFullDataset()
          : Promise.resolve({ books: [], verses: [] }),
      ]);
      return { articles, videos, entries, bible: searchBible(dataset, q) };
    },
    [q],
    `search:${q}`,
  );
  const articles =
    data?.articles.filter((a) =>
      `${a.title} ${a.seoDescription} ${a.tags.join(" ")}`
        .toLowerCase()
        .includes(q),
    ) ?? [];
  const videos =
    data?.videos.filter((v) =>
      `${v.title} ${v.description} ${v.category}`.toLowerCase().includes(q),
    ) ?? [];
  const entries =
    data?.entries.filter((e) =>
      `${e.title} ${e.summary}`.toLowerCase().includes(q),
    ) ?? [];
  return (
    <section className="wrap section">
      <p className="eyebrow">Esplora i contenuti</p>
      <h1 className="hero-title">
        C’è spazio per
        <br />
        <em>la tua domanda.</em>
      </h1>
      <GlobalSearch />
      {q && (
        <>
          <p className="my-8 text-sm muted">
            Risultati per «{params.get("q")}»
          </p>
          <ResourceState loading={loading} error={error} />
          <div className="grid md:grid-cols-3 gap-6">
            {articles.map((a) => (
              <ArticleCard article={a} key={a.id} />
            ))}
          </div>
          <div className="grid md:grid-cols-3 gap-6 mt-10">
            {videos.map((v) => (
              <VideoCard video={v} key={v.id} />
            ))}
          </div>
          {Boolean(data?.bible?.length) && (
            <section className="mt-10">
              <h2 className="section-title mb-6">Nelle Scritture.</h2>
              {data?.bible.map((v) => (
                <Link className="admin-panel block mb-3" to={v.url} key={v.id}>
                  <h3 className="font-display text-xl mb-2">{v.reference}</h3>
                  <p className="text-sm leading-7 muted">{v.text}</p>
                </Link>
              ))}
            </section>
          )}
          {entries.map((e) => (
            <Link
              className="admin-row"
              to={`${routes[e.kind]}/${e.slug}`}
              key={e.id}
            >
              {e.title}
              <ArrowRight size={15} />
            </Link>
          ))}
          {!loading &&
            !error &&
            !articles.length &&
            !videos.length &&
            !entries.length &&
            !data?.bible?.length && (
              <p className="empty-state">
                Nessun risultato. Prova con una parola più semplice oppure
                esplora le domande.
              </p>
            )}
        </>
      )}
    </section>
  );
}
export function PrivacyPage() {
  const { data, loading, error } = useResource(
    async () => {
      if (!isBackendConfigured) return null;
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "general")
        .maybeSingle();
      if (error) throw error;
      return data?.value;
    },
    [],
    "general",
  );
  return (
    <section className="wrap section max-w-3xl">
      <p className="eyebrow">I tuoi dati</p>
      <h1 className="hero-title">Privacy e cookie.</h1>
      <ResourceState loading={loading} error={error} />
      {data?.privacyText ? (
        <div className="whitespace-pre-line leading-8">{data.privacyText}</div>
      ) : (
        <p className="status-message">
          Informativa in preparazione: il titolare deve completare contatti,
          finalità, tempi di conservazione e modalità di esercizio dei diritti
          prima di attivare il servizio pubblico.
        </p>
      )}
      <h2 className="section-title mt-10 mb-5">Video e contenuti esterni</h2>
      <p className="leading-8 muted">
        I lettori YouTube si attivano solo dopo il tuo consenso sul singolo
        video. Le anteprime video possono essere caricate dai server delle
        immagini YouTube. Non vengono caricati strumenti di analisi o pubblicità
        da questa applicazione. L’accesso all’area personale usa memoria locale
        per mantenere la sessione.
      </p>
      {data?.privacyEmail && (
        <a
          className="text-link underline mt-6"
          href={`mailto:${data.privacyEmail}`}
        >
          {data.privacyEmail}
        </a>
      )}
    </section>
  );
}
