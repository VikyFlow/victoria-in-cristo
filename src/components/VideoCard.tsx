import { Play, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Video } from "../types/content";
export function VideoCard({ video }: { video: Video }) {
  return (
    <Link to={`/video/${video.id}`} className="article-card video-card">
      <div className="video-image">
        <img
          src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith("/images/forest.jpg"))
              e.currentTarget.src = "/images/forest.jpg";
          }}
        />
        <span className="play-circle" aria-hidden="true">
          <Play size={22} fill="currentColor" />
        </span>
        {video.duration && (
          <span className="video-duration">{video.duration}</span>
        )}
      </div>
      <div className="article-card-copy">
        <span className="category">
          {video.source === "original" ? "Dal ministero" : "Video consigliato"}{" "}
          · {video.category}
        </span>
        <h3>{video.title}</h3>
        <p className="line-clamp-2">{video.description}</p>
        <span className="text-link">
          Guarda il video <ArrowUpRight size={20} />
        </span>
      </div>
    </Link>
  );
}
