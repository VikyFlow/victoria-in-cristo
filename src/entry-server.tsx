import { searchBible } from "./services/bibleSearch";
import { renderToPipeableStream } from "react-dom/server";
import { Suspense } from "react";
import { PassThrough } from "node:stream";
import { StaticRouter, useRoutes, matchRoutes } from "react-router-dom";
import { routes } from "./routes/router";
import { AuthProvider } from "./auth/AuthProvider";
import { ResourceProvider } from "./hooks/useResource";
import { supabaseService } from "./services/supabaseService";
import { editorialService } from "./services/editorialService";
import { supabase, isBackendConfigured } from "./lib/supabaseClient";
import { homepageDefaults, journeys } from "./data/siteDefaults";
import { bibleService } from "./services/bibleService";
import { bibleBooks } from "./data/bibleMockData";
import bibleDataset from "../public/data/bibleRiveduta.json";
import type { EditorialEntry } from "./types/content";
const App = () => useRoutes(routes);
export async function render(url: string, metaOnly = false) {
  const pathname = new URL(url, "http://localhost").pathname;
  const data: Record<string, unknown> = {};
  let title = "Victoria in Cristo",
    description = homepageDefaults.subtitle,
    image = homepageDefaults.image,
    status = 200,
    noindex = /^\/(admin|login|area-utente|ricerca)(\/|$)/.test(pathname);
  let schema: Record<string, unknown> | null = null;
  const articles = () => supabaseService.getPublishedArticles();
  const kinds: Record<string, EditorialEntry["kind"]> = {
    "fede-in-azione": "action",
    domande: "question",
    testimonianze: "testimony",
    percorsi: "path",
    "piani-lettura": "reading-plan",
  };
  const parts = pathname.split("/").filter(Boolean);
  if (pathname === "/") {
    const [items, videos, settings] = await Promise.all([
      articles(),
      supabaseService.getVideos(),
      editorialService.homepage(),
    ]);
    data.homeContent = { articles: items, videos };
    data.homepage = settings;
    title = settings.title;
    description = settings.subtitle;
    image = settings.image;
    schema = {
      "@type": "Organization",
      name: "Victoria in Cristo",
      url: "https://www.victoriaincristo.com",
    };
  } else if (pathname === "/articoli" || pathname === "/blog") {
    data.articles = await articles();
    title = "Articoli di fede, Bibbia e vita";
  } else if (parts[0] === "articoli" && parts[1]) {
    const [item, items] = await Promise.all([
      supabaseService.getArticleBySlug(parts[1]),
      articles(),
    ]);
    data[`article:${parts[1]}`] = { article: item, articles: items };
    if (!item) {
      status = 404;
      noindex = true;
      title = "Pagina non trovata";
    } else {
      title = item.title;
      description = item.seoDescription;
      image = item.coverImage;
      schema = {
        "@type": "Article",
        headline: item.title,
        description,
        datePublished: item.publishedAt,
        author: {
          "@type": "Person",
          name: item.authorName || "Victoria in Cristo",
        },
      };
    }
  } else if (parts[0] === "video") {
    const videos = await supabaseService.getVideos();
    data.videos = videos;
    title = "Video e insegnamenti biblici";
    if (parts[1]) {
      const v = videos.find((v) => v.id === parts[1]);
      if (!v) {
        status = 404;
        noindex = true;
      } else {
        title = v.title;
        description = v.description;
        image = `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`;
        if (v.source === "original" && v.publishedAt)
          schema = {
            "@type": "VideoObject",
            name: v.title,
            description: v.description,
            thumbnailUrl: image,
            uploadDate: v.publishedAt,
            embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtubeId}`,
          };
      }
    }
  } else if (kinds[parts[0]]) {
    const kind = kinds[parts[0]];
    const entries = await editorialService.entries(kind);
    data[`entries:${kind}`] = entries;
    title = {
      action: "Fede in azione — Evangelizzazione e vita cristiana",
      question: "Domande e risposte bibliche",
      testimony: "Testimonianze di fede",
      path: "Percorsi di crescita",
      "reading-plan": "Piani di lettura biblica",
    }[kind];
    if (kind === "action")
      description =
        "Risorse bibliche e passi concreti per condividere il Vangelo, servire e accompagnare altre persone nella fede in Gesù.";
    if (parts[1]) {
      const entry = entries.find((e) => e.slug === parts[1]);
      const journey =
        parts[0] === "percorsi"
          ? journeys.find((j) => j.slug === parts[1])
          : undefined;
      if (entry || journey) {
        title = entry?.title || journey!.title;
        description = entry?.summary || journey!.description;
        if (kind === "path")
          data[`journey:${parts[1]}`] = { articles: await articles(), entries };
      } else {
        status = 404;
        noindex = true;
        title = "Pagina non trovata";
      }
    }
  } else if (pathname === "/scopri-gesu") {
    data["entries:path"] = await editorialService.entries("path");
    title = "Scopri Gesù: un percorso in sette passi";
  } else if (pathname === "/ricerca") {
    const [items, videos, entries] = await Promise.all([
      articles(),
      supabaseService.getVideos(),
      editorialService.entries(),
    ]);
    const q = (new URL(url, "http://localhost").searchParams.get("q") || "")
      .trim()
      .toLowerCase();
    data[`search:${q}`] = {
      articles: items,
      videos,
      entries,
      bible: searchBible(bibleDataset as never, q),
    };
    title = "Cerca domande, articoli e video";
  } else if (pathname === "/privacy") {
    if (isBackendConfigured) {
      const result = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "general")
        .maybeSingle();
      if (result.error) throw result.error;
      data.general = result.data?.value ?? null;
    }
    title = "Privacy e cookie";
  } else if (parts[0] === "bibbia") {
    bibleService.setServerDataset(bibleDataset as never);
    data.bibleDataset = {
      ...bibleDataset,
      verses: bibleDataset.verses.filter((v) => {
        const book = bibleDataset.books.find((b) => b.slug === parts[1]);
        return (
          book &&
          v.bookId === book.id &&
          v.chapterNumber === Number(parts[2] || 1)
        );
      }),
      verseNotes: [],
    };
    title = "Leggi ed esplora la Bibbia";
    if (parts[1]) {
      const book = bibleService.getBook(parts[1]);
      if (!book) {
        status = 404;
        noindex = true;
      } else {
        const chapter = Number(parts[2] || 1);
        if (
          !Number.isInteger(chapter) ||
          chapter < 1 ||
          chapter > book.chapterCount
        ) {
          status = 404;
          noindex = true;
        }
        title = `${book.name}${parts[2] ? ` ${chapter}` : ""} — Bibbia`;
        description = book.description;
      }
    }
  } else if (pathname === "/newsletter")
    title = "Newsletter — Risorse bibliche nella tua email";
  else if (pathname === "/la-mia-storia") {
    data["entries:testimony"] = await editorialService.entries("testimony");
    title = "La mia storia — Victoria in Cristo";
  } else if (
    !/^\/(login|admin|area-utente|bibbia-pratica|come-ti-senti)(\/|$)/.test(
      pathname,
    )
  ) {
    status = 404;
    noindex = true;
    title = "Pagina non trovata";
  }
  if (
    !matchRoutes(routes, pathname)?.some(
      (m) => m.route.path && m.route.path !== "*",
    )
  ) {
    status = 404;
    noindex = true;
    title = "Pagina non trovata";
  }
  data.general = await editorialService.general();
  const html = metaOnly
    ? ""
    : await renderHtml(
        <ResourceProvider value={data}>
          <AuthProvider>
            <StaticRouter location={url}>
              <Suspense fallback={<p>Caricamento…</p>}>
                <App />
              </Suspense>
            </StaticRouter>
          </AuthProvider>
        </ResourceProvider>,
      );
  return { html, data, title, description, image, status, noindex, schema };
}

function renderHtml(element: React.ReactNode): Promise<string> {
  return new Promise((resolve, reject) => {
    let html = "";
    let stream: ReturnType<typeof renderToPipeableStream>;
    const output = new PassThrough();
    output.on("data", (chunk) => {
      html += chunk.toString();
    });
    output.on("end", () => resolve(html));
    output.on("error", reject);
    stream = renderToPipeableStream(element, {
      onAllReady() {
        stream.pipe(output);
      },
      onShellError: reject,
      onError: reject,
    });
    setTimeout(() => stream.abort(), 15000).unref();
  });
}
