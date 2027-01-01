import { useEffect, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import { supabaseService } from "../services/supabaseService";
import { editorialService } from "../services/editorialService";
import { supabase } from "../lib/supabaseClient";
import { homepageDefaults, editorialCategories } from "../data/siteDefaults";
import { useAuth } from "../auth/AuthProvider";
import { VisualEditor } from "../components/VisualEditor";
import type {
  Article,
  EditorialEntry,
  HomepageSettings,
  Video,
} from "../types/content";
const sections = [
  ["dashboard", "Dashboard"],
  ["articoli", "Articoli"],
  ["domande", "Domande e risposte"],
  ["video", "Video"],
  ["categorie", "Categorie"],
  ["tags", "Tag"],
  ["fede-in-azione", "Fede in azione"],
  ["testimonianze", "Storie e pagina Chi sono"],
  ["percorsi", "Percorsi di crescita"],
  ["piani", "Piani di lettura"],
  ["media", "Libreria multimediale"],
  ["homepage", "Homepage"],
  ["utenti", "Utenti e ruoli"],
  ["newsletter", "Newsletter"],
  ["impostazioni", "Impostazioni"],
  ["seo", "SEO e redirect"],
];
const kinds: Record<string, EditorialEntry["kind"]> = {
  domande: "question",
  "fede-in-azione": "action",
  testimonianze: "testimony",
  percorsi: "path",
  piani: "reading-plan",
};
export function AdminDashboardPage() {
  const { section = "dashboard" } = useParams();
  const { user, logout } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [entries, setEntries] = useState<EditorialEntry[]>([]);
  const [entry, setEntry] = useState<EditorialEntry | null>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const [home, setHome] = useState<HomepageSettings>(homepageDefaults);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  async function load() {
    setBusy(true);
    setError("");
    try {
      if (["dashboard", "articoli", "homepage", "video"].includes(section))
        setArticles(await supabaseService.getArticles());
      if (["dashboard", "video", "homepage"].includes(section))
        setVideos(await supabaseService.getVideos(true));
      if (section === "homepage") setHome(await editorialService.homepage());
      if (kinds[section])
        setEntries(await editorialService.entries(kinds[section], true));
      if (section === "media") setRows(await editorialService.media());
      const tables: Record<string, string> = {
        categorie: "categories",
        tags: "tags",
        newsletter: "newsletter_subscribers",
        utenti: "users",
        seo: "redirects",
        impostazioni: "site_settings",
      };
      if (tables[section]) {
        const { data, error } = await supabase
          .from(tables[section])
          .select("*");
        if (error) throw error;
        setRows(data ?? []);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    setEntry(null);
    setVideo(null);
    setRows([]);
    setNotice("");
    load();
  }, [section]);
  async function action(
    run: () => Promise<unknown>,
    message = "Modifiche salvate.",
    refresh = true,
  ) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await run();
      if (refresh) await load();
      setNotice(message);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const updateEntry = (key: string, value: unknown) =>
    setEntry((e) => (e ? { ...e, [key]: value } : e));
  const updateVideo = (key: string, value: unknown) =>
    setVideo((v) => (v ? { ...v, [key]: value } : v));
  return (
    <section className="wrap section">
      <div className="section-top">
        <div>
          <p className="eyebrow mb-3">Victoria in Cristo · Studio editoriale</p>
          <h1 className="section-title">
            {sections.find(([id]) => id === section)?.[1] || "Dashboard"}
          </h1>
        </div>
        <button className="text-link" onClick={logout}>
          Esci
        </button>
      </div>
      <div className="admin-shell">
        <nav className="admin-nav" aria-label="Amministrazione">
          {sections.map(([id, label]) => (
            <NavLink
              key={id}
              to={id === "dashboard" ? "/admin" : `/admin/gestione/${id}`}
              end
            >
              {label}
            </NavLink>
          ))}
          <Link to="/admin/bibbia">Gestione Bibbia</Link>
        </nav>
        <div className="min-w-0">
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="status-message">
              {notice}
            </p>
          )}
          {busy && (
            <p role="status" className="text-sm mb-5 muted">
              Operazione in corso…
            </p>
          )}
          {section === "dashboard" && (
            <>
              <p className="muted leading-7 mb-6">
                Benvenuta, {user?.name}. Crea, cura e pubblica i contenuti da
                qui.
              </p>
              <div className="grid sm:grid-cols-3 gap-4 mb-8">
                {[
                  [articles.length, "Articoli"],
                  [
                    articles.filter((a) => a.status === "draft").length,
                    "Bozze",
                  ],
                  [videos.length, "Video"],
                ].map(([n, label]) => (
                  <div className="admin-panel" key={label}>
                    <p className="font-display text-4xl mb-2">{n}</p>
                    <p className="text-sm muted">{label}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-3 flex-wrap">
                <Link className="btn" to="/admin/articoli/nuovo">
                  Scrivi un articolo
                </Link>
                <Link className="btn secondary" to="/admin/gestione/video">
                  Aggiungi un video
                </Link>
              </div>
              <div className="admin-panel mt-8">
                <h2 className="text-xl mb-3">
                  Contenuti del precedente prototipo
                </h2>
                <p className="text-sm leading-7 muted">
                  Se hai articoli salvati solo in questo browser, puoi copiarli
                  nel database. I dati locali restano intatti. Non ripetere
                  l’importazione: può creare duplicati.
                </p>
                <button
                  className="chip mt-4"
                  disabled={busy}
                  onClick={() =>
                    action(
                      () => editorialService.importLocalArticles(),
                      "Articoli locali importati.",
                    )
                  }
                >
                  Importa articoli locali
                </button>
              </div>
            </>
          )}
          {section === "articoli" && (
            <div className="admin-panel">
              <Link className="btn mb-5" to="/admin/articoli/nuovo">
                Nuovo articolo
              </Link>
              {articles.map((a) => (
                <div className="admin-row" key={a.id}>
                  <div>
                    <p className="font-display text-xl">{a.title}</p>
                    <p className="text-xs muted mt-2">
                      {a.status} · {a.category} ·{" "}
                      {new Date(a.publishedAt).toLocaleDateString("it-IT")}
                    </p>
                  </div>
                  <Link className="chip" to={`/admin/articoli/${a.id}`}>
                    Modifica
                  </Link>
                </div>
              ))}
            </div>
          )}
          {kinds[section] && (
            <>
              <button
                className="btn mb-6"
                onClick={() =>
                  setEntry({
                    id: crypto.randomUUID(),
                    kind: kinds[section],
                    title: "",
                    slug: "",
                    summary: "",
                    content: "",
                    references: [],
                    articleIds: [],
                    videoIds: [],
                    status: "draft",
                  })
                }
              >
                Nuovo contenuto
              </button>
              {!entry &&
                entries.map((e) => (
                  <div className="admin-row" key={e.id}>
                    <div>
                      <h2 className="text-xl">{e.title}</h2>
                      <p className="text-xs muted mt-1">
                        {e.status} · /{e.slug}
                      </p>
                    </div>
                    <button className="chip" onClick={() => setEntry(e)}>
                      Modifica
                    </button>
                  </div>
                ))}
              {entry && (
                <form
                  className="form-grid admin-panel"
                  onSubmit={(e) => {
                    e.preventDefault();
                    action(
                      () => editorialService.saveEntry(entry),
                      "Contenuto salvato.",
                    );
                  }}
                >
                  <label>
                    Titolo
                    <input
                      required
                      value={entry.title}
                      onChange={(e) => {
                        updateEntry("title", e.target.value);
                        if (!entries.some((x) => x.id === entry.id))
                          updateEntry("slug", slugify(e.target.value));
                      }}
                    />
                  </label>
                  <label>
                    Slug
                    <input
                      required
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      value={entry.slug}
                      onChange={(e) => updateEntry("slug", e.target.value)}
                    />
                  </label>
                  <label>
                    Introduzione
                    <textarea
                      value={entry.summary}
                      onChange={(e) => updateEntry("summary", e.target.value)}
                    />
                  </label>
                  <VisualEditor
                    value={entry.content}
                    onChange={(v) => updateEntry("content", v)}
                    onError={setError}
                  />
                  <label>
                    Riferimenti biblici (uno per riga)
                    <textarea
                      value={entry.references.join("\n")}
                      onChange={(e) =>
                        updateEntry("references", e.target.value.split("\n"))
                      }
                    />
                  </label>
                  <label>
                    ID degli articoli correlati, separati da virgola
                    <input
                      value={entry.articleIds.join(",")}
                      onChange={(e) =>
                        updateEntry(
                          "articleIds",
                          e.target.value
                            .split(",")
                            .map((x) => x.trim())
                            .filter(Boolean),
                        )
                      }
                    />
                  </label>
                  <label>
                    ID dei video correlati, separati da virgola
                    <input
                      value={entry.videoIds.join(",")}
                      onChange={(e) =>
                        updateEntry(
                          "videoIds",
                          e.target.value
                            .split(",")
                            .map((x) => x.trim())
                            .filter(Boolean),
                        )
                      }
                    />
                  </label>
                  <label>
                    Stato
                    <select
                      value={entry.status}
                      onChange={(e) => updateEntry("status", e.target.value)}
                    >
                      <option value="draft">Bozza</option>
                      <option value="published">Pubblicato</option>
                      <option value="archived">Archiviato</option>
                    </select>
                  </label>
                  <div className="flex gap-3">
                    <button className="btn" disabled={busy}>
                      Salva
                    </button>
                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => setEntry(null)}
                    >
                      Chiudi
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
          {section === "video" && (
            <>
              <button
                className="btn mb-6"
                onClick={() => {
                  setYoutubeUrl("");
                  setVideo({
                    id: crypto.randomUUID(),
                    title: "",
                    category: "Insegnamenti",
                    youtubeId: "",
                    description: "",
                    duration: "",
                    topics: [],
                    source: "recommended",
                    status: "draft",
                  });
                }}
              >
                Aggiungi video da YouTube
              </button>
              {!video &&
                videos.map((v) => (
                  <div className="admin-row" key={v.id}>
                    <div>
                      <h2 className="text-lg">{v.title}</h2>
                      <p className="text-xs muted">
                        {v.source === "original" ? "Originale" : "Consigliato"}{" "}
                        · {v.status}
                      </p>
                    </div>
                    <button
                      className="chip"
                      onClick={() => {
                        setVideo(v);
                        setYoutubeUrl(
                          `https://www.youtube.com/watch?v=${v.youtubeId}`,
                        );
                      }}
                    >
                      Modifica
                    </button>
                  </div>
                ))}
              {video && (
                <form
                  className="form-grid admin-panel"
                  onSubmit={(e) => {
                    e.preventDefault();
                    action(() => editorialService.saveVideo(video));
                  }}
                >
                  <label>
                    Link YouTube
                    <input
                      type="url"
                      required
                      value={youtubeUrl}
                      onChange={(e) => {
                        setYoutubeUrl(e.target.value);
                        try {
                          const u = new URL(e.target.value);
                          const id =
                            u.hostname === "youtu.be"
                              ? u.pathname.slice(1)
                              : [
                                    "youtube.com",
                                    "www.youtube.com",
                                    "m.youtube.com",
                                  ].includes(u.hostname)
                                ? u.searchParams.get("v") ||
                                  u.pathname.match(
                                    /\/(?:shorts|embed)\/([\w-]{11})/,
                                  )?.[1]
                                : "";
                          updateVideo("youtubeId", id || "");
                        } catch {
                          updateVideo("youtubeId", "");
                        }
                      }}
                    />
                  </label>
                  <button
                    className="chip"
                    type="button"
                    disabled={!video.youtubeId || busy}
                    onClick={() =>
                      action(async () => {
                        const {
                          data: { session },
                        } = await supabase.auth.getSession();
                        const response = await fetch(
                          `/api/youtube-metadata?id=${encodeURIComponent(video.youtubeId)}`,
                          {
                            headers: {
                              Authorization: `Bearer ${session?.access_token || ""}`,
                            },
                          },
                        );
                        if (!response.ok)
                          throw new Error(
                            "Metadati non disponibili. Compila titolo e canale manualmente, oppure avvia il server di produzione.",
                          );
                        const data = await response.json();
                        setVideo({
                          ...video,
                          title: data.title,
                          channel: data.channel,
                          duration: data.duration || video.duration,
                          description: data.description || video.description,
                        });
                      }, "Metadati recuperati.")
                    }
                  >
                    Recupera titolo e canale
                  </button>
                  {video.youtubeId && (
                    <img
                      className="max-h-52 object-cover"
                      src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`}
                      alt="Anteprima video"
                    />
                  )}
                  {[
                    ["Titolo editoriale", "title"],
                    ["Categoria", "category"],
                    ["Canale", "channel"],
                    ["Predicatore", "preacher"],
                    ["Durata", "duration"],
                    ["Playlist tematica", "playlist"],
                  ].map(([label, key]) => (
                    <label key={key}>
                      {label}
                      <input
                        required={key === "title"}
                        value={String(video[key as keyof Video] || "")}
                        onChange={(e) => updateVideo(key, e.target.value)}
                      />
                    </label>
                  ))}
                  <label>
                    Descrizione
                    <textarea
                      value={video.description}
                      onChange={(e) =>
                        updateVideo("description", e.target.value)
                      }
                    />
                  </label>
                  <fieldset>
                    <legend className="text-sm mb-3">Articoli associati</legend>
                    {articles
                      .filter((a) => a.status === "published")
                      .map((a) => (
                        <label className="consent py-1" key={a.id}>
                          <input
                            type="checkbox"
                            checked={
                              video.relatedArticleIds?.includes(a.id) || false
                            }
                            onChange={(e) =>
                              updateVideo(
                                "relatedArticleIds",
                                e.target.checked
                                  ? [...(video.relatedArticleIds || []), a.id]
                                  : (video.relatedArticleIds || []).filter(
                                      (id) => id !== a.id,
                                    ),
                              )
                            }
                          />
                          {a.title}
                        </label>
                      ))}
                  </fieldset>
                  <label>
                    Riflessione personale
                    <textarea
                      value={video.reflection || ""}
                      onChange={(e) =>
                        updateVideo("reflection", e.target.value)
                      }
                    />
                  </label>
                  <label>
                    Tag, separati da virgole
                    <input
                      value={video.topics.join(", ")}
                      onChange={(e) =>
                        updateVideo(
                          "topics",
                          e.target.value.split(",").map((x) => x.trim()),
                        )
                      }
                    />
                  </label>
                  <label>
                    Provenienza
                    <select
                      value={video.source}
                      onChange={(e) => updateVideo("source", e.target.value)}
                    >
                      <option value="recommended">
                        Consigliato · altro ministero
                      </option>
                      <option value="original">
                        Originale · nostro ministero
                      </option>
                    </select>
                  </label>
                  <label>
                    Stato
                    <select
                      value={video.status}
                      onChange={(e) => updateVideo("status", e.target.value)}
                    >
                      <option value="draft">Bozza</option>
                      <option value="published">Pubblicato</option>
                      <option value="archived">Archiviato</option>
                    </select>
                  </label>
                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={video.featured || false}
                      onChange={(e) =>
                        updateVideo("featured", e.target.checked)
                      }
                    />
                    Video in evidenza
                  </label>
                  <div className="flex gap-3">
                    <button className="btn" disabled={busy}>
                      Salva video
                    </button>
                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => setVideo(null)}
                    >
                      Chiudi
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
          {section === "homepage" && (
            <form
              className="form-grid admin-panel"
              onSubmit={(e) => {
                e.preventDefault();
                action(() => editorialService.saveHomepage(home));
              }}
            >
              <label>
                Titolo principale
                <input
                  required
                  value={home.title}
                  onChange={(e) => setHome({ ...home, title: e.target.value })}
                />
              </label>
              <label>
                Sottotitolo
                <textarea
                  value={home.subtitle}
                  onChange={(e) =>
                    setHome({ ...home, subtitle: e.target.value })
                  }
                />
              </label>
              <label>
                URL fotografia
                <input
                  value={home.image}
                  onChange={(e) => setHome({ ...home, image: e.target.value })}
                />
              </label>
              <label>
                Carica fotografia
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      action(
                        async () => {
                          const url = await supabaseService.uploadImage(file);
                          if (!url) throw new Error("Upload non riuscito");
                          setHome((h) => ({ ...h, image: url }));
                        },
                        "Foto caricata: premi Salva homepage per confermare.",
                        false,
                      );
                  }}
                />
              </label>
              <label>
                Descrizione fotografia
                <input
                  value={home.imageAlt}
                  onChange={(e) =>
                    setHome({ ...home, imageAlt: e.target.value })
                  }
                />
              </label>
              <fieldset>
                <legend className="text-sm mb-4">Articoli in evidenza</legend>
                {articles.map((a) => (
                  <label className="consent py-1" key={a.id}>
                    <input
                      type="checkbox"
                      checked={home.featuredArticleIds.includes(a.id)}
                      onChange={(e) =>
                        setHome({
                          ...home,
                          featuredArticleIds: e.target.checked
                            ? [...home.featuredArticleIds, a.id]
                            : home.featuredArticleIds.filter(
                                (id) => id !== a.id,
                              ),
                        })
                      }
                    />
                    {a.title}
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend className="text-sm mb-4">Video in evidenza</legend>
                {videos.map((v) => (
                  <label className="consent py-1" key={v.id}>
                    <input
                      type="checkbox"
                      checked={home.featuredVideoIds.includes(v.id)}
                      onChange={(e) =>
                        setHome({
                          ...home,
                          featuredVideoIds: e.target.checked
                            ? [...home.featuredVideoIds, v.id]
                            : home.featuredVideoIds.filter((id) => id !== v.id),
                        })
                      }
                    />
                    {v.title}
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend className="text-sm">
                  Ordine e visibilità delle sezioni
                </legend>
                {home.sections.map((s, i) => (
                  <div className="admin-row" key={s.id}>
                    <label className="consent">
                      <input
                        type="checkbox"
                        checked={s.enabled}
                        onChange={(e) =>
                          setHome({
                            ...home,
                            sections: home.sections.map((x) =>
                              x.id === s.id
                                ? { ...x, enabled: e.target.checked }
                                : x,
                            ),
                          })
                        }
                      />
                      {(
                        {
                          paths: "Percorsi",
                          questions: "Domande",
                          articles: "Articoli",
                          jesus: "Scopri Gesù",
                          videos: "Video",
                          action: "Fede in azione",
                          testimonies: "Fede in azione",
                          newsletter: "Newsletter",
                        } as Record<string, string>
                      )[s.id] || s.id}
                    </label>
                    <div className="flex gap-2">
                      {[-1, 1].map((delta) => (
                        <button
                          type="button"
                          key={delta}
                          className="chip"
                          aria-label={delta < 0 ? "Sposta su" : "Sposta giù"}
                          disabled={
                            i + delta < 0 || i + delta >= home.sections.length
                          }
                          onClick={() => {
                            const next = [...home.sections];
                            [next[i], next[i + delta]] = [
                              next[i + delta],
                              next[i],
                            ];
                            setHome({ ...home, sections: next });
                          }}
                        >
                          {delta < 0 ? "↑" : "↓"}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </fieldset>
              <button className="btn" disabled={busy}>
                Salva homepage
              </button>
            </form>
          )}
          {section === "media" && (
            <div className="admin-panel">
              <label className="form-grid">
                Carica immagine
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      action(async () => {
                        if (!(await supabaseService.uploadImage(file)))
                          throw new Error("Upload non riuscito");
                      });
                  }}
                />
              </label>
              <div className="grid sm:grid-cols-2 gap-4 mt-6">
                {rows.map((r) => (
                  <div key={r.name}>
                    <img
                      src={r.url}
                      alt={r.name}
                      className="aspect-video object-cover"
                    />
                    <button
                      className="text-link"
                      onClick={() =>
                        navigator.clipboard
                          .writeText(r.url)
                          .then(() => setNotice("URL copiato."))
                      }
                    >
                      Copia URL
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {["categorie", "tags"].includes(section) && (
            <div className="admin-panel">
              <form
                className="flex gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const f = new FormData(form);
                  const name = String(f.get("name"));
                  action(async () => {
                    const { error } = await supabase
                      .from(section === "categorie" ? "categories" : "tags")
                      .insert({ name, slug: slugify(name) });
                    if (error) throw error;
                    form.reset();
                  });
                }}
              >
                <input
                  name="name"
                  className="input"
                  placeholder="Nome"
                  aria-label="Nome"
                  required
                />
                <button className="btn" disabled={busy}>
                  Aggiungi
                </button>
              </form>
              {rows.map((r) => (
                <div className="admin-row" key={r.id}>
                  <span>{r.name}</span>
                  <button
                    className="chip"
                    onClick={() => {
                      const name = window.prompt("Nuovo nome", r.name);
                      if (name)
                        action(async () => {
                          const { error } = await supabase
                            .from(
                              section === "categorie" ? "categories" : "tags",
                            )
                            .update({ name, slug: slugify(name) })
                            .eq("id", r.id);
                          if (error) throw error;
                        });
                    }}
                  >
                    Rinomina
                  </button>
                </div>
              ))}
            </div>
          )}
          {section === "newsletter" && (
            <div className="admin-panel">
              <p className="muted text-sm mb-5">
                {rows.length} iscritti. L’invio delle email richiede un servizio
                newsletter configurato sul server.
              </p>
              <button
                className="chip"
                onClick={() => {
                  const blob = new Blob(
                    [
                      "email,nome,data\n" +
                        rows
                          .map((r) =>
                            [r.email, r.name, r.created_at]
                              .map(
                                (v) =>
                                  '"' +
                                  String(v ?? "")
                                    .replace(/^[=+@-]/, "'")
                                    .replace(/"/g, '""') +
                                  '"',
                              )
                              .join(","),
                          )
                          .join("\n"),
                    ],
                    { type: "text/csv;charset=utf-8" },
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "newsletter.csv";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Esporta CSV
              </button>
              {rows.map((r) => (
                <div className="admin-row" key={r.id}>
                  <span className="text-sm break-all">{r.email}</span>
                  <button
                    className="chip"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Confermi la cancellazione dell’iscrizione?",
                        )
                      )
                        action(async () => {
                          const { error } = await supabase
                            .from("newsletter_subscribers")
                            .delete()
                            .eq("id", r.id);
                          if (error) throw error;
                        });
                    }}
                  >
                    Disiscrivi
                  </button>
                </div>
              ))}
            </div>
          )}
          {section === "utenti" && (
            <div className="admin-panel">
              <p className="muted text-sm mb-4">
                I permessi sono verificati da Postgres. La modifica dei ruoli
                richiede la funzione amministrativa dedicata.
              </p>
              {rows.map((r) => (
                <div className="admin-row" key={r.id}>
                  <div className="text-sm">
                    <p>{r.name}</p>
                    <p className="muted break-all">{r.email}</p>
                  </div>
                  <select
                    className="input max-w-32"
                    aria-label={`Ruolo di ${r.name}`}
                    disabled={r.id === user?.id}
                    value={r.role}
                    onChange={(e) =>
                      action(async () => {
                        const { error } = await supabase.rpc("admin_set_role", {
                          target_id: r.id,
                          new_role: e.target.value,
                        });
                        if (error) throw error;
                      })
                    }
                  >
                    <option value="user">Utente</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              ))}
            </div>
          )}
          {section === "impostazioni" && (
            <form
              className="admin-panel form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                action(async () => {
                  const { error } = await supabase
                    .from("site_settings")
                    .upsert({ key: "general", value: Object.fromEntries(f) });
                  if (error) throw error;
                });
              }}
            >
              <p className="muted text-sm">
                Questi dati alimentano la pagina privacy. Completa l’informativa
                prima del lancio.
              </p>
              {[
                ["Nome del titolare", "owner"],
                ["Email di contatto privacy", "privacyEmail"],
                ["Informativa privacy completa", "privacyText"],
                ["YouTube (URL verificato)", "youtubeUrl"],
                ["Instagram (URL verificato)", "instagramUrl"],
              ].map(([label, key]) => (
                <label key={key}>
                  {label}
                  <textarea
                    name={key}
                    defaultValue={
                      rows.find((r) => r.key === "general")?.value?.[key] || ""
                    }
                  />
                </label>
              ))}
              <button className="btn" disabled={busy}>
                Salva impostazioni
              </button>
            </form>
          )}
          {section === "seo" && (
            <div className="admin-panel">
              <p className="text-sm muted leading-7 mb-5">
                Title, descrizione, canonical e dati strutturati derivano dai
                contenuti. Sitemap: /sitemap.xml. I redirect seguenti sono
                applicati dal server di produzione.
              </p>
              <form
                className="form-grid"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  action(async () => {
                    const { error } = await supabase.from("redirects").insert({
                      from_path: f.get("from"),
                      to_path: f.get("to"),
                    });
                    if (error) throw error;
                  });
                }}
              >
                <label>
                  Vecchio percorso
                  <input
                    name="from"
                    placeholder="/vecchio-articolo"
                    pattern="/.*"
                    required
                  />
                </label>
                <label>
                  Nuovo percorso
                  <input
                    name="to"
                    placeholder="/articoli/nuovo-articolo"
                    pattern="/.*"
                    required
                  />
                </label>
                <button className="btn" disabled={busy}>
                  Crea redirect 301
                </button>
              </form>
              {rows.map((r) => (
                <p className="admin-row text-xs break-all" key={r.id}>
                  {r.from_path} → {r.to_path}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
function slugify(v: string) {
  return v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
