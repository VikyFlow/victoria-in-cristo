import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArticleCard } from "../components/ArticleCard";
import { ResourceState } from "../components/ResourceState";
import { supabaseService } from "../services/supabaseService";
import { useResource } from "../hooks/useResource";
export function BlogPage() {
  const [params] = useSearchParams();
  const [category, setCategory] = useState("Tutte");
  const [q, setQ] = useState(params.get("q") || "");
  const [page, setPage] = useState(1);
  const {
    data = [],
    loading,
    error,
  } = useResource(() => supabaseService.getPublishedArticles(), [], "articles");
  const categories = Array.from(new Set(data.map((a) => a.category)));
  const filtered = useMemo(
    () =>
      data.filter(
        (a) =>
          (category === "Tutte" || a.category === category) &&
          `${a.title} ${a.seoDescription} ${a.tags.join(" ")}`
            .toLowerCase()
            .includes(q.toLowerCase()),
      ),
    [data, category, q],
  );
  const total = Math.max(1, Math.ceil(filtered.length / 9));
  return (
    <section className="wrap section">
      <p className="eyebrow mb-4">Il magazine · Victoria in Cristo</p>
      <h1 className="hero-title">
        Parole da leggere.
        <br />
        <em>Verità da vivere.</em>
      </h1>
      <p className="muted max-w-xl leading-7 mb-8">
        Riflessioni, approfondimenti biblici e domande sincere. Per conoscere
        Gesù e crescere nella fede, ogni giorno.
      </p>
      <label className="form-grid mb-6">
        <span className="text-sm">
          Cerca articoli per titolo, argomento o tag
          <input
            type="search"
            value={q}
            placeholder="Cosa vuoi approfondire?"
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </span>
      </label>
      <div className="flex gap-2 overflow-x-auto pb-5 mb-6">
        {["Tutte", ...categories].map((c) => (
          <button
            key={c}
            className={`chip ${c === category ? "active" : ""}`}
            aria-pressed={c === category}
            onClick={() => {
              setCategory(c);
              setPage(1);
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <ResourceState loading={loading} error={error} />
      <div className="grid gap-x-7 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
        {filtered.slice((page - 1) * 9, page * 9).map((a) => (
          <ArticleCard article={a} key={a.id} />
        ))}
      </div>
      {!loading && !error && !filtered.length && (
        <p className="empty-state">
          Nessun articolo trovato. Prova un altro argomento.
        </p>
      )}
      {total > 1 && (
        <nav
          aria-label="Paginazione articoli"
          className="flex justify-center gap-5 mt-10"
        >
          <button
            className="chip"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Precedente
          </button>
          <span className="self-center text-sm">
            {page} / {total}
          </span>
          <button
            className="chip"
            disabled={page === total}
            onClick={() => setPage(page + 1)}
          >
            Successiva
          </button>
        </nav>
      )}
    </section>
  );
}
