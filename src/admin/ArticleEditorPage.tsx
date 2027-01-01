import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabaseService } from "../services/supabaseService";
import { editorialService } from "../services/editorialService";
import { supabase } from "../lib/supabaseClient";
import { useResource } from "../hooks/useResource";
import { editorialCategories } from "../data/siteDefaults";
import { VisualEditor } from "../components/VisualEditor";
import { sanitizeHtml } from "../lib/sanitize";
import type { Article, ContentStatus } from "../types/content";
export function ArticleEditorPage() {
  const { id } = useParams();
  const { data: categoryNames = [] } = useResource(async () => {
    const { data, error } = await supabase.from("categories").select("name");
    if (error) throw error;
    return (data ?? []).map((r) => r.name as string);
  });
  const navigate = useNavigate();
  const [article, setArticle] = useState<Article | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [versions, setVersions] = useState<any[]>([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const dirty = useRef(false);
  const editVersion = useRef(0);
  const saving = useRef(false);
  useEffect(() => {
    let active = true;
    setArticle(null);
    if (id === "nuovo") {
      setArticle({
        id: crypto.randomUUID(),
        title: "",
        slug: "",
        seoDescription: "",
        category: editorialCategories[0],
        tags: [],
        coverImage: "",
        coverAlt: "",
        authorName: "Victoria in Cristo",
        content: "",
        keyVerse: "",
        practicalApplication: "",
        prayer: "",
        status: "draft",
        publishedAt: new Date().toISOString(),
        readingTime: "1 min",
      });
      return;
    }
    supabaseService
      .getArticles()
      .then((items) => {
        if (!active) return;
        const found = items.find((a) => a.id === id);
        if (!found) throw new Error("Articolo non trovato.");
        setArticle(found);
        setSlugTouched(true);
      })
      .catch((e) => setError(e.message));
    return () => {
      active = false;
    };
  }, [id]);
  function update<K extends keyof Article>(key: K, value: Article[K]) {
    dirty.current = true;
    editVersion.current++;
    setArticle((current) =>
      current
        ? {
            ...current,
            [key]: value,
            ...(key === "title" && !slugTouched
              ? { slug: slugify(String(value)) }
              : {}),
          }
        : null,
    );
  }
  async function save(status: ContentStatus, automatic = false) {
    if (!article || saving.current) return;
    if (!article.title.trim() || !article.slug) {
      if (!automatic)
        setError("Inserisci un titolo e uno slug prima di salvare.");
      return;
    }
    if (
      status === "published" &&
      (!article.content.replace(/<[^>]*>/g, "").trim() ||
        !article.seoDescription.trim())
    ) {
      setError("Aggiungi contenuto e descrizione SEO prima di pubblicare.");
      return;
    }
    const snapshot = article;
    const savedVersion = editVersion.current;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      const words = article.content
        .replace(/<[^>]*>/g, " ")
        .split(/\s+/)
        .filter(Boolean).length;
      const saved = await supabaseService.saveArticle({
        ...article,
        content: sanitizeHtml(article.content),
        status,
        readingTime: `${Math.max(1, Math.ceil(words / 200))} min`,
      });
      if (savedVersion === editVersion.current) dirty.current = false;
      setArticle((current) => (current === snapshot ? saved : current));
      setNotice(
        `${automatic ? "Bozza salvata automaticamente" : "Salvato"} alle ${new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}`,
      );
      if (id === "nuovo" && !dirty.current)
        navigate(`/admin/articoli/${saved.id}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (
      !article ||
      article.status !== "draft" ||
      !dirty.current ||
      !article.title
    )
      return;
    const timer = setTimeout(() => save("draft", true), 12000);
    return () => clearTimeout(timer);
  }, [article, busy]);
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);
  if (!article)
    return (
      <section className="wrap section">
        <p role={error ? "alert" : "status"}>
          {error || "Caricamento editor…"}
        </p>
      </section>
    );
  const field = (
    label: string,
    key:
      | "title"
      | "slug"
      | "seoDescription"
      | "coverImage"
      | "coverAlt"
      | "authorName"
      | "keyVerse"
      | "practicalApplication"
      | "prayer",
    textarea = false,
  ) => (
    <label>
      {label}
      {textarea ? (
        <textarea
          value={article[key] || ""}
          onChange={(e) => update(key, e.target.value)}
        />
      ) : (
        <input
          value={article[key] || ""}
          onChange={(e) => {
            if (key === "slug") setSlugTouched(true);
            update(key, e.target.value);
          }}
        />
      )}
    </label>
  );
  return (
    <section className="wrap section max-w-4xl">
      <Link className="text-link" to="/admin">
        ← Dashboard
      </Link>
      <p className="eyebrow mt-6">Studio editoriale</p>
      <h1 className="section-title mt-3 mb-8">
        {article.title || "Un nuovo articolo."}
      </h1>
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
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          save(article.status);
        }}
      >
        {field("Titolo", "title")}
        {field("Indirizzo della pagina (slug)", "slug")}
        {field("Descrizione SEO / sottotitolo", "seoDescription", true)}
        <div className="grid sm:grid-cols-2 gap-5">
          <label>
            Categoria
            <select
              value={article.category}
              onChange={(e) => update("category", e.target.value)}
            >
              {Array.from(
                new Set([
                  article.category,
                  ...categoryNames,
                  ...editorialCategories,
                ]),
              ).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {field("Autore", "authorName")}
        </div>
        <label>
          Tag, separati da virgola
          <input
            value={article.tags.join(", ")}
            onChange={(e) =>
              update(
                "tags",
                e.target.value.split(",").map((t) => t.trim()),
              )
            }
          />
        </label>
        {field("URL della copertina", "coverImage")}
        <label>
          Carica copertina dalla galleria
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              try {
                const url = await supabaseService.uploadImage(file);
                if (!url) throw new Error("Caricamento non riuscito.");
                update("coverImage", url);
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        {article.coverImage && (
          <img
            src={article.coverImage}
            alt={article.coverAlt || "Anteprima copertina"}
            className="max-h-60 object-cover rounded"
          />
        )}
        {field("Testo alternativo della copertina", "coverAlt")}
        <div>
          <p className="text-sm mb-3">Contenuto dell’articolo</p>
          <VisualEditor
            value={article.content}
            onChange={(v) => update("content", v)}
            onError={setError}
          />
        </div>
        {field("Versetto chiave e riferimento", "keyVerse", true)}
        {field("Applicazione pratica", "practicalApplication", true)}
        {field("Preghiera", "prayer", true)}
        <label>
          Data e ora di pubblicazione (ora locale)
          <input
            type="datetime-local"
            value={toLocal(article.publishedAt)}
            onChange={(e) => {
              if (e.target.value)
                update("publishedAt", new Date(e.target.value).toISOString());
            }}
          />
        </label>
        <p className="text-xs muted">
          Con stato «Pubblicato» e data futura, l’articolo diventa pubblico
          automaticamente alla data indicata.
        </p>
        <div className="sticky bottom-2 bg-deepblack border border-gold/20 p-3 flex flex-wrap gap-3 rounded z-20">
          <button
            disabled={busy}
            type="button"
            className="btn secondary"
            onClick={() => save("draft")}
          >
            Salva bozza
          </button>
          <button
            disabled={busy}
            className="btn"
            type="button"
            onClick={() => save("published")}
          >
            {busy ? "Salvataggio…" : "Pubblica / programma"}
          </button>
          <button
            className="text-link"
            type="button"
            onClick={() => setPreview(!preview)}
          >
            Anteprima
          </button>
          <button
            disabled={busy}
            className="text-link"
            type="button"
            onClick={() => save("archived")}
          >
            Archivia
          </button>
        </div>
      </form>
      {preview && (
        <section className="admin-panel content-prose mt-8">
          <p className="eyebrow">Anteprima non pubblicata</p>
          <h2>{article.title}</h2>
          <div
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(article.content) }}
          />
        </section>
      )}
      <section className="mt-10">
        <button
          className="text-link"
          onClick={async () => {
            try {
              setVersions(await editorialService.versions(article.id));
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          Carica versioni precedenti
        </button>
        {versions.map((v) => (
          <div className="admin-row" key={v.id}>
            <span className="text-sm">
              {new Date(v.created_at).toLocaleString("it-IT")}
            </span>
            <button
              className="chip"
              onClick={() => {
                dirty.current = true;
                setArticle({
                  ...article,
                  title: v.snapshot.title,
                  slug: v.snapshot.slug,
                  content: v.snapshot.content,
                  seoDescription: v.snapshot.seo_description,
                  category: v.snapshot.category,
                  tags: v.snapshot.tags,
                  coverImage: v.snapshot.cover_image,
                  coverAlt: v.snapshot.cover_alt,
                  keyVerse: v.snapshot.key_verse,
                  practicalApplication: v.snapshot.practical_application,
                  prayer: v.snapshot.prayer,
                  status: "draft",
                });
                setNotice(
                  "Versione caricata nell’editor. Salva la bozza per confermare il recupero.",
                );
              }}
            >
              Recupera in bozza
            </button>
          </div>
        ))}
      </section>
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
function toLocal(v: string) {
  const d = new Date(v);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
