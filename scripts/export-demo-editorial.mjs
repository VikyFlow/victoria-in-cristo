// Builds only the offline preview dataset from the reviewed SQL starter content.
// This script never connects to Supabase or changes production.
import { PGlite } from "@electric-sql/pglite";
import { readFile, writeFile } from "node:fs/promises";
const db = new PGlite();
try {
  await db.exec(
    `CREATE TABLE public.editorial_entries(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),kind text,title text,slug text,summary text,content text,"references" text[],article_ids uuid[] DEFAULT '{}',video_ids uuid[] DEFAULT '{}',cover_image text DEFAULT '',status text,UNIQUE(kind,slug));`,
  );
  for (const source of [
    "supabase/seed-editorial.sql",
    "supabase/seed-reading-plan.sql",
    "supabase/seed-faith-in-action.sql",
  ])
    await db.exec(await readFile(source, "utf8"));
  const { rows } = await db.query(
    "SELECT * FROM public.editorial_entries ORDER BY kind,slug",
  );
  const entries = rows.map((r) => ({
    id: `demo-${r.slug}`,
    kind: r.kind,
    title: r.title,
    slug: r.slug,
    summary: r.summary,
    content: r.content,
    references: r.references || [],
    articleIds: r.article_ids || [],
    videoIds: r.video_ids || [],
    status: r.status,
    coverImage: r.cover_image || "",
  }));
  await writeFile(
    "src/data/demoEditorial.json",
    JSON.stringify(entries, null, 2) + "\n",
  );
  console.log(
    `Offline preview: ${entries.length} editorial entries generated. No remote writes.`,
  );
} finally {
  await db.close();
}
