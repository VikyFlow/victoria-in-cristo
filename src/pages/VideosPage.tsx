import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { VideoCard } from "../components/VideoCard";
import { supabaseService } from "../services/supabaseService";
import { useResource } from "../hooks/useResource";
import { ResourceState } from "../components/ResourceState";

const videosPerPage = 20;

export function VideosPage() {
  const {
    data: videos = [],
    loading,
    error,
  } = useResource(() => supabaseService.getVideos(), [], "videos");
  const [category, setCategory] = useState("Tutte");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [channel, setChannel] = useState("");
  const [playlist, setPlaylist] = useState("");
  const [page, setPage] = useState(1);
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    return videos.filter((video) => {
      const matchesCategory =
        category === "Tutte" || video.category === category;
      const searchable =
        `${video.title} ${video.category} ${video.description} ${video.topics.join(" ")} ${video.channel || ""} ${video.preacher || ""} ${video.playlist || ""}`.toLowerCase();
      return (
        matchesCategory &&
        searchable.includes(normalizedQuery) &&
        (source === "all" || (video.source || "recommended") === source) &&
        (!channel || video.channel === channel) &&
        (!playlist || video.playlist === playlist)
      );
    });
  }, [category, normalizedQuery, videos, source, channel, playlist]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / videosPerPage));
  const paginated = filtered.slice(
    (page - 1) * videosPerPage,
    page * videosPerPage,
  );

  useEffect(() => {
    setPage(1);
  }, [category, normalizedQuery, videos, source, channel, playlist]);

  return (
    <section className="min-h-screen bg-deepblack px-4 py-10 text-warm sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            Video
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-6xl">
            Video che possono cambiare la tua prospettiva
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-warm/65">
            Insegnamenti biblici, testimonianze e contenuti di crescita
            spirituale scelti per rispondere a domande vere.
          </p>
        </div>

        <label className="mb-4 flex items-center gap-3 rounded-lg border border-gold/10 bg-white px-4 py-3">
          <Search size={19} className="text-gold" />
          <input
            aria-label="Cerca nella biblioteca video"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cerca un video..."
            className="w-full bg-transparent text-warm outline-none placeholder:text-warm/35"
          />
        </label>

        <div className="mb-7 flex gap-2 overflow-x-auto pb-2">
          {["Tutte", ...Array.from(new Set(videos.map((v) => v.category)))].map(
            (item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                  category === item
                    ? "bg-midnight text-warm"
                    : "border border-gold/10 text-warm/70 hover:border-[#C9A96E] hover:text-warm"
                }`}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <div className="form-grid grid sm:grid-cols-3 gap-3 mb-8">
          <label>
            Provenienza
            <select value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="all">Tutti i video</option>
              <option value="original">Dal nostro ministero</option>
              <option value="recommended">
                Consigliati da altri ministeri
              </option>
            </select>
          </label>
          <label>
            Predicatori e canali
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
            >
              <option value="">Tutti i canali</option>
              {Array.from(
                new Set(videos.map((v) => v.channel).filter(Boolean)),
              ).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Playlist
            <select
              value={playlist}
              onChange={(e) => setPlaylist(e.target.value)}
            >
              <option value="">Tutte le playlist</option>
              {Array.from(
                new Set(videos.map((v) => v.playlist).filter(Boolean)),
              ).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <ResourceState loading={loading} error={error} />
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {paginated.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>

        {!filtered.length ? (
          <p className="mt-8 rounded-lg border border-gold/10 bg-white p-5 text-sm font-bold text-warm/65">
            Nessun video trovato.
          </p>
        ) : null}

        {filtered.length ? (
          <div className="mt-8 flex flex-col gap-4 rounded-lg border border-gold/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-bold text-warm/75">
              Mostrando{" "}
              {Math.min((page - 1) * videosPerPage + 1, filtered.length)}-
              {Math.min(page * videosPerPage, filtered.length)} di{" "}
              {filtered.length} video
            </p>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
                className="inline-flex items-center gap-2 rounded-full border border-gold/10 px-4 py-2 text-sm font-semibold text-warm/75 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft size={16} /> Indietro
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (item) => (
                  <button
                    key={item}
                    onClick={() => setPage(item)}
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                      page === item
                        ? "bg-midnight text-warm"
                        : "border border-gold/10 text-warm/70"
                    }`}
                  >
                    {item}
                  </button>
                ),
              )}
              <button
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page === totalPages}
                className="inline-flex items-center gap-2 rounded-full border border-gold/10 px-4 py-2 text-sm font-semibold text-warm/75 disabled:cursor-not-allowed disabled:opacity-35"
              >
                Avanti <ChevronRight size={16} />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
