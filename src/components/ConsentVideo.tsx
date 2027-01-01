import { useState } from "react";
export function ConsentVideo({
  id,
  title = "Video YouTube",
}: {
  id: string;
  title?: string;
}) {
  const [consent, setConsent] = useState(false);
  if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
  return (
    <div className="aspect-video my-6 bg-midnight rounded overflow-hidden">
      {consent ? (
        <iframe
          className="w-full h-full"
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <div className="h-full flex flex-col items-center justify-center p-5 text-center gap-3">
          <p className="text-sm leading-6">
            Per riprodurre questo video è necessaria una connessione a YouTube.
          </p>
          <button className="btn" onClick={() => setConsent(true)}>
            Consenti e riproduci
          </button>
          <a
            className="text-xs underline"
            href={`https://www.youtube.com/watch?v=${id}`}
            target="_blank"
            rel="noreferrer"
          >
            Apri su YouTube
          </a>
        </div>
      )}
    </div>
  );
}
