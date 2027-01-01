import { Clock, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Article } from "../types/content";
export function ArticleCard({ article }: { article: Article }) {
  return (
    <Link
      to={`/articoli/${article.slug}`}
      className="article-card editorial-card"
    >
      <div className="article-image">
        <img
          loading="lazy"
          src={article.coverImage || "/images/mountains.jpg"}
          alt={article.coverAlt || ""}
          onError={(e) => {
            if (!e.currentTarget.src.endsWith("/images/mountains.jpg"))
              e.currentTarget.src = "/images/mountains.jpg";
          }}
        />
        <span className="card-arrow" aria-hidden="true">
          <ArrowUpRight size={24} />
        </span>
      </div>
      <div className="article-card-copy">
        <span className="category">{article.category}</span>
        <h3>{article.title}</h3>
        <p>{article.seoDescription}</p>
        <div className="article-meta">
          <span>{article.authorName || "Victoria in Cristo"}</span>
          <span aria-hidden="true">/</span>
          <Clock size={14} />
          <span>{article.readingTime || "3 min"}</span>
        </div>
      </div>
    </Link>
  );
}
