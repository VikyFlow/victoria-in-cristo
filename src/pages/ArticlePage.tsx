import { BibleReferenceLink } from "../components/BibleReferenceLink";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Heart, Share2, ArrowRight } from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { supabaseService } from "../services/supabaseService";
import { useResource } from "../hooks/useResource";
import { ResourceState } from "../components/ResourceState";
import { ArticleCard } from "../components/ArticleCard";
import { NotFoundPage } from "./NotFoundPage";
import { HtmlContent } from "../components/HtmlContent";
import { sanitizeHtml, prepareArticle } from "../lib/sanitize";
export function ArticlePage() {
  const { slug } = useParams();
  const { user, updateUser } = useAuth();
  const [message, setMessage] = useState("");
  const { data, loading, error } = useResource(
    async () => {
      const [article, articles] = await Promise.all([
        supabaseService.getArticleBySlug(slug || ""),
        supabaseService.getPublishedArticles(),
      ]);
      return { article, articles };
    },
    [slug],
    `article:${slug}`,
  );
  const article = data?.article;
  const prepared = useMemo(
    () => prepareArticle(article?.content || ""),
    [article?.content],
  );
  if (loading || error)
    return (
      <div className="wrap section">
        <ResourceState loading={loading} error={error} />
      </div>
    );
  if (!article) return <NotFoundPage />;
  const saved = user?.favoriteArticleIds.includes(article.id);
  const related = data!.articles
    .filter(
      (a) =>
        a.id !== article.id &&
        (a.category === article.category ||
          a.tags.some((t) => article.tags.includes(t))),
    )
    .slice(0, 3);
  return (
    <article>
      <header className="wrap section max-w-4xl">
        <nav className="breadcrumb" aria-label="Percorso">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/articoli">Articoli</Link>
          <span>/</span>
          <span>{article.category}</span>
        </nav>
        <p className="eyebrow">{article.category}</p>
        <h1 className="hero-title max-w-none">{article.title}</h1>
        <p className="text-lg leading-8 muted">{article.seoDescription}</p>
        <div className="flex gap-4 flex-wrap items-center mt-7 text-xs muted">
          <span>{article.authorName || "Victoria in Cristo"}</span>
          <span>·</span>
          <time dateTime={article.publishedAt}>
            {new Date(article.publishedAt).toLocaleDateString("it-IT", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
          <span>· {article.readingTime}</span>
          <button
            className="text-link"
            onClick={async () => {
              if (!user) {
                setMessage("Accedi per salvare questo articolo nei preferiti.");
                return;
              }
              try {
                await updateUser({
                  ...user,
                  favoriteArticleIds: saved
                    ? user.favoriteArticleIds.filter((id) => id !== article.id)
                    : [...user.favoriteArticleIds, article.id],
                });
              } catch {
                setMessage("Salvataggio non riuscito.");
              }
            }}
          >
            <Heart size={16} fill={saved ? "currentColor" : "none"} />{" "}
            {saved ? "Salvato" : "Salva"}
          </button>
          <button
            className="text-link"
            onClick={async () => {
              try {
                if (navigator.share)
                  await navigator.share({
                    title: article.title,
                    url: location.href,
                  });
                else {
                  await navigator.clipboard.writeText(location.href);
                  setMessage("Link copiato.");
                }
              } catch {
                setMessage("Condivisione annullata o non disponibile.");
              }
            }}
          >
            <Share2 size={16} />
            Condividi
          </button>
        </div>
        {message && (
          <p role="status" className="status-message">
            {message}
          </p>
        )}
      </header>
      {article.coverImage && (
        <div className="wrap">
          <img
            className="w-full max-h-[560px] object-cover rounded"
            src={article.coverImage}
            alt={article.coverAlt || ""}
          />
        </div>
      )}
      <section className="wrap section max-w-3xl">
        {prepared.headings.length >= 3 && (
          <nav aria-label="Indice dell’articolo" className="admin-panel mb-8">
            <p className="eyebrow mb-4">In questo articolo</p>
            {prepared.headings.map((h) => (
              <a
                href={`#${h.id}`}
                key={h.id}
                className="block py-2 text-sm underline"
              >
                {h.title}
              </a>
            ))}
          </nav>
        )}
        <div className="content-prose text-lg">
          <HtmlContent html={prepared.html} />
        </div>
        {article.keyVerse && (
          <blockquote className="content-prose mt-8">
            <p className="eyebrow mb-3">La Parola di Dio</p>
            <blockquote>{article.keyVerse}</blockquote>
            <BibleReferenceLink
              reference={article.keyVerse.split(/\s[-–—]\s/)[0]}
            />
          </blockquote>
        )}
        {article.practicalApplication && (
          <aside className="admin-panel mt-8">
            <p className="eyebrow mb-4">Un passo concreto</p>
            <p className="leading-8">{article.practicalApplication}</p>
          </aside>
        )}
        {article.prayer && (
          <aside className="mt-8">
            <p className="eyebrow mb-4">Una preghiera</p>
            <p className="font-display italic leading-8 text-lg">
              {article.prayer}
            </p>
          </aside>
        )}
        <Link className="text-link mt-10" to="/scopri-gesu">
          Continua a conoscere Gesù <ArrowRight size={16} />
        </Link>
      </section>
      {related.length > 0 && (
        <section className="wrap pb-16">
          <h2 className="section-title mb-8">Continua a esplorare.</h2>
          <div className="grid md:grid-cols-3 gap-7">
            {related.map((a) => (
              <ArticleCard article={a} key={a.id} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
