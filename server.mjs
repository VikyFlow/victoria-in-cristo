import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
try {
  process.loadEnvFile();
} catch {}
const app = express();
const origin = process.env.SITE_URL || "https://www.victoriaincristo.com";
const backendUrl = process.env.VITE_SUPABASE_URL;
const backendKey =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY;
const backend =
  backendUrl && backendKey
    ? createClient(backendUrl, backendKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: (input, init) =>
            fetch(input, { ...init, signal: AbortSignal.timeout(10000) }),
        },
      })
    : null;
const newsletterKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const newsletter =
  backendUrl && newsletterKey
    ? createClient(backendUrl, newsletterKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.locals.nonce = randomBytes(18).toString("base64");
  next();
});
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", (req, res) => `'nonce-${res.locals.nonce}'`],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "https:", "blob:", "data:"],
        connectSrc: [
          "'self'",
          ...(backendUrl
            ? [backendUrl, backendUrl.replace(/^https:/, "wss:")]
            : []),
        ],
        frameSrc: ["https://www.youtube-nocookie.com"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests:
          process.env.NODE_ENV === "production" ? [] : null,
      },
    },
  }),
);
app.use(express.json({ limit: "24kb" }));
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
app.use("/api", apiLimiter, (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.method !== "GET" &&
    req.headers.origin &&
    req.headers.origin !== origin &&
    req.headers.origin !== `http://localhost:${process.env.PORT || 3000}`
  )
    return res.status(403).json({ error: "Origine non autorizzata" });
  next();
});
app.post(
  "/api/newsletter",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 8,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  async (req, res) => {
    const { name = "", email, consent, website } = req.body || {};
    if (website) return res.json({ ok: true });
    if (
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      consent !== true ||
      typeof name !== "string" ||
      name.length > 150
    )
      return res
        .status(400)
        .json({ error: "Controlla indirizzo email e consenso." });
    if (!newsletter)
      return res
        .status(503)
        .json({ error: "Iscrizioni non ancora attive. Riprova più tardi." });
    try {
      const { error } = await newsletter.from("newsletter_subscribers").insert({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        consent: true,
      });
      if (error && error.code !== "23505") throw error;
      return res.json({ ok: true });
    } catch {
      return res
        .status(503)
        .json({ error: "Iscrizione non riuscita. Riprova più tardi." });
    }
  },
);
app.get("/api/youtube-metadata", async (req, res) => {
  if (!backend)
    return res.status(503).json({ error: "Backend non configurato" });
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  if (!token) return res.status(401).json({ error: "Accesso richiesto" });
  const {
    data: { user },
    error,
  } = await backend.auth.getUser(token);
  if (error || !user)
    return res.status(401).json({ error: "Sessione non valida" });
  const scoped = createClient(backendUrl, backendKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: admin } = await scoped.rpc("is_admin");
  if (admin !== true)
    return res.status(403).json({ error: "Permesso amministrativo richiesto" });
  const id = String(req.query.id || "");
  if (!/^[a-zA-Z0-9_-]{11}$/.test(id))
    return res.status(400).json({ error: "Video non valido" });
  try {
    const response = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error();
    const metadata = await response.json();
    const result = {
      id,
      title: metadata.title,
      channel: metadata.author_name,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
    if (process.env.YOUTUBE_API_KEY) {
      const endpoint = new URL("https://www.googleapis.com/youtube/v3/videos");
      endpoint.search = new URLSearchParams({
        id,
        part: "contentDetails,snippet",
        key: process.env.YOUTUBE_API_KEY,
      }).toString();
      const full = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
      if (full.ok) {
        const payload = await full.json();
        const item = payload.items?.[0];
        if (item) {
          result.duration = item.contentDetails?.duration;
          result.description = item.snippet?.description;
        }
      }
    }
    res.json(result);
  } catch {
    res.status(502).json({
      error: "Metadati non disponibili. Compila i campi manualmente.",
    });
  }
});
const root = fileURLToPath(new URL(".", import.meta.url));
const buildDir = process.env.BUILD_DIR || "dist";
app.use(
  "/assets",
  express.static(resolve(root, buildDir + "/client/assets"), {
    immutable: true,
    maxAge: "1y",
  }),
);
app.get("/robots.txt", (req, res) =>
  res
    .type("text/plain")
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /area-utente\nDisallow: /login\nDisallow: /ricerca\nSitemap: ${origin}/sitemap.xml\n`,
    ),
);
const xml = (value) =>
  String(value).replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c],
  );
app.get("/sitemap.xml", async (req, res) => {
  try {
    let paths = [
      "/",
      "/articoli",
      "/scopri-gesu",
      "/domande",
      "/bibbia",
      "/video",
      "/fede-in-azione",
      "/percorsi",
      "/piani-lettura",
      "/la-mia-storia",
    ];
    if (backend) {
      const [articles, videos, entries] = await Promise.all([
        backend
          .from("articles")
          .select("slug")
          .eq("status", "published")
          .lte("published_at", new Date().toISOString()),
        backend.from("videos").select("id").eq("status", "published"),
        backend
          .from("editorial_entries")
          .select("kind,slug")
          .eq("status", "published"),
      ]);
      for (const r of [articles, videos, entries]) if (r.error) throw r.error;
      paths.push(
        ...articles.data.map((a) => `/articoli/${a.slug}`),
        ...videos.data.map((v) => `/video/${v.id}`),
        ...entries.data
          .filter(
            (e) =>
              !e.slug.startsWith("scopri-gesu-") &&
              !(e.kind === "testimony" && e.slug === "la-mia-storia"),
          )
          .map(
            (e) =>
              `/${{ question: "domande", testimony: "testimonianze", action: "fede-in-azione", path: "percorsi", "reading-plan": "piani-lettura" }[e.kind]}/${e.slug}`,
          ),
      );
    }
    const bible = JSON.parse(
      await readFile(resolve(root, "public/data/bibleRiveduta.json"), "utf8"),
    );
    paths.push(
      ...bible.books.flatMap((b) => [
        ...Array.from(
          { length: b.chapterCount },
          (_, i) => `/bibbia/${b.slug}/${i + 1}`,
        ),
      ]),
    );
    res
      .type("application/xml")
      .send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...new Set(paths)].map((p) => `<url><loc>${xml(origin + p)}</loc></url>`).join("")}</urlset>`,
      );
  } catch {
    res
      .status(503)
      .type("text/plain")
      .send("Sitemap temporaneamente non disponibile");
  }
});
app.use(
  express.static(resolve(root, buildDir + "/client"), {
    index: false,
    maxAge: "1h",
  }),
);
const { render } = await import(
  new URL(`./${buildDir}/server/entry-server.js`, import.meta.url).href
);
const template = await readFile(
  resolve(root, buildDir + "/client/index.html"),
  "utf8",
);
app.get("/api/page-meta", async (req, res) => {
  const url = String(req.query.url || "/");
  if (!/^\/(?!\/)/.test(url) || url.length > 2048)
    return res.status(400).json({ error: "Percorso non valido" });
  try {
    const result = await render(url, true);
    res.json({
      title: `${result.title} | Victoria in Cristo`,
      canonical: origin + url.split("?")[0],
      schema: structuredData(
        result,
        origin + url.split("?")[0],
        new URL(result.image || "/images/mountains.jpg", origin).href,
      ),
      tags: {
        "og:title": `${result.title} | Victoria in Cristo`,
        "og:description": result.description,
        "og:image": new URL(result.image || "/images/mountains.jpg", origin)
          .href,
        "og:url": origin + url.split("?")[0],
        description: result.description,
        robots: result.noindex ? "noindex,nofollow" : "index,follow",
      },
    });
  } catch {
    res.status(503).json({ error: "Metadati non disponibili" });
  }
});

app.get("/{*path}", async (req, res) => {
  try {
    let path = req.path;
    const aliases = {
      "/blog": "/articoli",
      "/faq": "/domande",
      "/testimonianze": "/fede-in-azione",
      "/testimonianze/la-mia-storia": "/la-mia-storia",
      "/inizia-da-qui": "/scopri-gesu",
      "/admin/video-sync": "/admin/gestione/video",
    };
    if (aliases[path]) return res.redirect(301, aliases[path]);
    if (backend && !/^\/(admin|login|area-utente)(\/|$)/.test(path)) {
      const { data, error } = await backend
        .from("redirects")
        .select("to_path")
        .eq("from_path", path)
        .maybeSingle();
      if (error) throw error;
      if (
        data &&
        /^\/(?!\/)/.test(data.to_path) &&
        !/[\\\r\n\t]/.test(data.to_path)
      )
        return res.redirect(301, data.to_path);
    }
    if (/^\/bibbia\/[^/]+$/.test(path)) return res.redirect(301, path + "/1");
    const result = await render(req.originalUrl);
    const canonical = origin + (path === "/" ? "/" : path.replace(/\/$/, ""));
    const image = new URL(result.image || "/images/mountains.jpg", origin).href;
    const schema = structuredData(result, canonical, image);
    const title = `${result.title}${result.title === "Victoria in Cristo" ? "" : " | Victoria in Cristo"}`;
    const meta = `<title>${xml(title)}</title><meta name="description" content="${xml(result.description)}"><link rel="canonical" href="${xml(canonical)}"><meta name="robots" content="${result.noindex ? "noindex,nofollow" : "index,follow"}"><meta property="og:type" content="${result.schema?.["@type"] === "Article" ? "article" : "website"}"><meta property="og:title" content="${xml(title)}"><meta property="og:description" content="${xml(result.description)}"><meta property="og:url" content="${xml(canonical)}"><meta property="og:image" content="${xml(image)}"><meta property="og:locale" content="it_IT"><meta name="twitter:card" content="summary_large_image">`;
    const json = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
    const body = template
      .replace("<!--app-head-->", meta)
      .replace(
        '<div id="root"></div>',
        `<div id="root">${result.html}</div><script nonce="${res.locals.nonce}">window.__PUBLIC_DATA__=${json(result.data)}</script>${schema ? `<script type="application/ld+json" nonce="${res.locals.nonce}">${json(schema)}</script>` : ""}`,
      );
    res.status(result.status).set("Cache-Control", "no-store").send(body);
  } catch (e) {
    console.error(
      "Rendering pubblico non disponibile:",
      e?.code || e?.name || "errore",
    );
    res
      .status(503)
      .set("Retry-After", "60")
      .type("html")
      .send(
        '<!doctype html><html lang="it"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Victoria in Cristo</title><h1>Torniamo tra poco.</h1><p>I contenuti non sono al momento disponibili. Riprova fra qualche minuto.</p></html>',
      );
  }
});
app.use((error, req, res, next) => {
  res
    .status(error.status === 400 ? 400 : 500)
    .json({ error: "Richiesta non valida." });
});
const port = Number(process.env.PORT || 3000);
app.listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log(`Victoria in Cristo: http://localhost:${port}`),
);

function structuredData(result, canonical, image) {
  if (result.noindex) return null;
  const items = [];
  if (result.schema) items.push({ ...result.schema, url: canonical, image });
  const pathname = new URL(canonical).pathname;
  if (pathname !== "/") {
    const parts = pathname.split("/").filter(Boolean);
    const labels = {
      articoli: "Articoli",
      video: "Video",
      domande: "Domande e risposte",
      bibbia: "Bibbia",
      testimonianze: "Storie di fede",
      "fede-in-azione": "Fede in azione",
      percorsi: "Percorsi",
      "scopri-gesu": "Scopri Gesù",
      "piani-lettura": "Piani di lettura",
      "la-mia-storia": "Chi sono",
    };
    const crumbs = [
      { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
    ];
    parts.forEach((part, i) =>
      crumbs.push({
        "@type": "ListItem",
        position: i + 2,
        name: i === parts.length - 1 ? result.title : labels[part] || part,
        item: origin + "/" + parts.slice(0, i + 1).join("/"),
      }),
    );
    items.push({ "@type": "BreadcrumbList", itemListElement: crumbs });
  }
  return items.length
    ? { "@context": "https://schema.org", "@graph": items }
    : null;
}
