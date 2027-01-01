import { ArrowLeft, Heart, Share2 } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { ArticleCard } from "../components/ArticleCard";
import { VideoCard } from "../components/VideoCard";
import { useState } from "react";
import { supabaseService } from "../services/supabaseService";
import { useResource } from "../hooks/useResource";
import { ResourceState } from "../components/ResourceState";
import { NotFoundPage } from "./NotFoundPage";

export function VideoDetailPage() {
  const { id } = useParams();
  const [consent, setConsent] = useState(false);
  const {
    data: videos = [],
    loading,
    error,
  } = useResource(() => supabaseService.getVideos(), [], "videos");
  const { data: articles = [] } = useResource(() =>
    supabaseService.getPublishedArticles(),
  );
  const video = videos.find((item) => item.id === id);
  const { user, updateUser } = useAuth();

  if (loading || error)
    return (
      <div className="wrap section">
        <ResourceState loading={loading} error={error} />
      </div>
    );
  if (!video) return <NotFoundPage />;

  const videoId = video.id;
  const videoTitle = video.title;
  const youtubeId = video.youtubeId;
  const favoriteVideoIds = user?.favoriteVideoIds ?? [];
  const saved = favoriteVideoIds.includes(videoId);
  const related = videos
    .filter((item) => item.id !== video.id && item.category === video.category)
    .slice(0, 3);

  function toggleFavorite() {
    if (!user) return;
    updateUser({
      ...user,
      favoriteVideoIds: saved
        ? favoriteVideoIds.filter((item) => item !== videoId)
        : [...favoriteVideoIds, videoId],
    });
  }

  async function shareVideo() {
    const url = `https://www.youtube.com/watch?v=${youtubeId}`;
    const text = `${videoTitle}\n${url}`;
    if (navigator.share) {
      await navigator.share({ title: videoTitle, text, url });
      return;
    }
    await navigator.clipboard.writeText(text);
  }

  return (
    <section className="min-h-screen bg-deepblack px-4 py-8 text-warm sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/video"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gold"
        >
          <ArrowLeft size={17} /> Torna ai video
        </Link>

        <div className="mt-6 overflow-hidden rounded-lg border border-gold/10 bg-white">
          <div className="aspect-video bg-black">
            {consent ? (
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}`}
                title={video.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="h-full grid place-content-center text-center p-6 bg-midnight">
                <p className="text-sm mb-4 max-w-md">
                  Il video è ospitato su YouTube. Riproducendolo autorizzi la
                  connessione a YouTube per questo contenuto.
                </p>
                <button className="btn" onClick={() => setConsent(true)}>
                  Consenti e riproduci
                </button>
                <a
                  className="text-link justify-center mt-3"
                  href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Apri su YouTube
                </a>
              </div>
            )}
          </div>
          <div className="p-5 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
                  {video.source === "original"
                    ? "Contenuto originale"
                    : "Consigliato da altri ministeri"}{" "}
                  · {video.category} · {video.duration}
                </p>
                <h1 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-5xl">
                  {video.title}
                </h1>
                <p className="mt-4 max-w-3xl text-base leading-7 text-warm/68">
                  {video.description}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={toggleFavorite}
                  className="inline-flex items-center gap-2 rounded-full border border-gold/10 px-4 py-3 text-sm font-semibold text-warm/75 hover:text-gold"
                >
                  <Heart size={17} fill={saved ? "currentColor" : "none"} />{" "}
                  Salva
                </button>
                <button
                  onClick={shareVideo}
                  className="inline-flex items-center gap-2 rounded-full bg-midnight px-4 py-3 text-sm font-semibold text-warm"
                >
                  <Share2 size={17} /> Condividi
                </button>
              </div>
            </div>
            {video.channel && (
              <p className="mt-4 text-sm">
                Canale: {video.channel}{" "}
                {video.preacher && ` · ${video.preacher}`}
              </p>
            )}
            {video.reflection && (
              <aside className="admin-panel mt-4">
                <h2 className="text-xl mb-3">Una riflessione sul video</h2>
                <p>{video.reflection}</p>
              </aside>
            )}
            {!user ? (
              <p className="mt-4 text-sm text-warm/70">
                Accedi per salvare questo video nei preferiti.
              </p>
            ) : null}
          </div>
        </div>

        {articles.some((a) => video.relatedArticleIds?.includes(a.id)) && (
          <section className="mt-10">
            <h2 className="section-title mb-7">Risorse per approfondire.</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {articles
                .filter((a) => video.relatedArticleIds?.includes(a.id))
                .map((a) => (
                  <ArticleCard article={a} key={a.id} />
                ))}
            </div>
          </section>
        )}
        {related.length ? (
          <div className="mt-10">
            <h2 className="mb-4 text-2xl font-semibold">
              Altri video su questo tema
            </h2>
            <div className="grid gap-5 md:grid-cols-3">
              {related.map((item) => (
                <VideoCard key={item.id} video={item} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
