import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const legacy = await readFile(
  new URL("../supabase/migration.sql", import.meta.url),
  "utf8",
);
const integrity = await readFile(
  new URL(
    "../supabase/migrations/202612310002_integrity_and_taxonomy.sql",
    import.meta.url,
  ),
  "utf8",
);
const seed = await readFile(
  new URL("../supabase/seed-editorial.sql", import.meta.url),
  "utf8",
);
const migration = await readFile(
  new URL(
    "../supabase/migrations/202612310001_editorial_platform.sql",
    import.meta.url,
  ),
  "utf8",
);
const faithMigration = await readFile(
  new URL(
    "../supabase/migrations/202612310003_faith_in_action.sql",
    import.meta.url,
  ),
  "utf8",
);
const faithSeed = await readFile(
  new URL("../supabase/seed-faith-in-action.sql", import.meta.url),
  "utf8",
);
const admin = "00000000-0000-4000-8000-000000000001",
  user = "00000000-0000-4000-8000-000000000002",
  article = "00000000-0000-4000-8000-000000000003";
async function setup() {
  const db = new PGlite();
  await db.exec(
    `CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE SCHEMA auth;CREATE SCHEMA storage;CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}');CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid(),bucket_id text,name text,metadata jsonb,created_at timestamptz DEFAULT now());ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;GRANT USAGE ON SCHEMA public,auth,storage TO anon,authenticated,service_role;GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA storage TO anon,authenticated,service_role;`,
  );
  await db.exec(legacy);
  await db.exec(
    `INSERT INTO public.users(id,name,email,role) VALUES('${admin}','Admin','admin@example.test','admin'),('${user}','Reader','reader@example.test','user'); INSERT INTO public.articles(id,title,slug,content,status,published_at) VALUES('${article}','Legacy article','legacy','<p>Preserved</p>','published',now()-interval '1 day');`,
  );
  await db.exec(migration);
  await db.exec(integrity);
  await db.exec(faithMigration);
  await db.exec(faithSeed);
  await db.exec(faithSeed);
  await db.exec(seed);
  await db.exec(seed);
  await db.exec(
    `GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO anon,authenticated,service_role;`,
  );
  return db;
}
async function as(db, role, id, query) {
  await db.exec(
    `SET ROLE ${role};SELECT set_config('request.jwt.claim.sub','${id || ""}',false);`,
  );
  try {
    return await db.query(query);
  } finally {
    await db.exec("RESET ROLE");
  }
}
test("additive migration preserves legacy content and enforces publication, roles, revisions, redirects and audit", async () => {
  const db = await setup();
  try {
    assert.equal(
      (await db.query("SELECT count(*)::int AS n FROM public.articles")).rows[0]
        .n,
      1,
    );
    assert.equal(
      (await as(db, "anon", null, "SELECT * FROM public.articles")).rows.length,
      1,
    );
    await assert.rejects(
      as(
        db,
        "authenticated",
        user,
        "UPDATE public.users SET role='admin' WHERE id=auth.uid()",
      ),
      /Role changes/,
    );
    await assert.rejects(
      as(
        db,
        "authenticated",
        user,
        `SELECT public.admin_set_role('${admin}','user')`,
      ),
      /Not authorized/,
    );
    assert.equal(
      (await as(db, "authenticated", user, "SELECT * FROM public.users")).rows
        .length,
      1,
    );
    assert.equal(
      (await as(db, "authenticated", admin, "SELECT * FROM public.users")).rows
        .length,
      2,
    );
    await as(
      db,
      "authenticated",
      admin,
      `UPDATE public.articles SET title='Edited',slug='new-slug' WHERE id='${article}'`,
    );
    assert.equal(
      (
        await as(
          db,
          "authenticated",
          admin,
          "SELECT * FROM public.article_versions",
        )
      ).rows.length,
      1,
    );
    assert.equal(
      (await as(db, "anon", null, "SELECT * FROM public.article_versions")).rows
        .length,
      0,
    );
    assert.equal(
      (
        await as(
          db,
          "anon",
          null,
          "SELECT to_path FROM public.redirects WHERE from_path='/articoli/legacy'",
        )
      ).rows[0].to_path,
      "/articoli/new-slug",
    );
    await as(
      db,
      "authenticated",
      admin,
      `UPDATE public.articles SET published_at=now()+interval '1 day' WHERE id='${article}'`,
    );
    assert.equal(
      (await as(db, "anon", null, "SELECT * FROM public.articles")).rows.length,
      0,
    );
    await as(
      db,
      "authenticated",
      admin,
      `UPDATE public.articles SET status='draft' WHERE id='${article}'`,
    );
    assert.equal(
      (await as(db, "anon", null, "SELECT * FROM public.articles")).rows.length,
      0,
    );
    assert.ok(
      (await as(db, "authenticated", admin, "SELECT * FROM public.audit_logs"))
        .rows.length >= 3,
    );
    await as(
      db,
      "authenticated",
      admin,
      "INSERT INTO public.editorial_entries(kind,title,slug,status,content) VALUES('question','Question','question','draft','private')",
    );
    assert.equal(
      (
        await as(
          db,
          "anon",
          null,
          "SELECT * FROM public.questions WHERE slug='question'",
        )
      ).rows.length,
      0,
    );
    await as(
      db,
      "authenticated",
      admin,
      "UPDATE public.editorial_entries SET status='published'",
    );
    assert.equal(
      (
        await as(
          db,
          "anon",
          null,
          "SELECT * FROM public.questions WHERE slug='question'",
        )
      ).rows.length,
      1,
    );
    await as(
      db,
      "authenticated",
      admin,
      `UPDATE public.articles SET category='New category',tags=ARRAY['New tag'] WHERE id='${article}'`,
    );
    assert.equal(
      (await db.query("SELECT count(*)::int AS n FROM public.article_tags"))
        .rows[0].n,
      1,
    );
    await as(
      db,
      "authenticated",
      admin,
      "UPDATE public.categories SET name='Renamed' WHERE name='New category'",
    );
    assert.equal(
      (
        await db.query(
          `SELECT category FROM public.articles WHERE id='${article}'`,
        )
      ).rows[0].category,
      "Renamed",
    );
    await as(
      db,
      "authenticated",
      admin,
      `SELECT public.admin_set_role('${user}','admin')`,
    );
    assert.equal(
      (await db.query(`SELECT role FROM public.users WHERE id='${user}'`))
        .rows[0].role,
      "admin",
    );
    await db.exec(
      "INSERT INTO auth.users(id,email) VALUES('00000000-0000-4000-8000-000000000005','new@example.test')",
    );
    assert.equal(
      (
        await db.query(
          "SELECT role FROM public.users WHERE email='new@example.test'",
        )
      ).rows[0].role,
      "user",
    );
  } finally {
    await db.close();
  }
});

test("faith in action is a separate CMS kind and preserves the personal story", async () => {
  const db = await setup();
  try {
    assert.equal(
      (await as(db, "anon", null, "SELECT * FROM public.faith_actions")).rows
        .length,
      4,
    );
    assert.equal(
      (
        await as(
          db,
          "anon",
          null,
          "SELECT * FROM public.testimonials WHERE slug='la-mia-storia'",
        )
      ).rows.length,
      1,
    );
    await as(
      db,
      "authenticated",
      admin,
      "UPDATE public.editorial_entries SET status='draft' WHERE kind='action' AND slug='condividere-il-vangelo'",
    );
    assert.equal(
      (await as(db, "anon", null, "SELECT * FROM public.faith_actions")).rows
        .length,
      3,
    );
    assert.equal(
      (
        await as(
          db,
          "authenticated",
          admin,
          "SELECT * FROM public.faith_actions",
        )
      ).rows.length,
      4,
    );
    assert.equal(
      (
        await as(
          db,
          "anon",
          null,
          "SELECT to_path FROM public.redirects WHERE from_path='/testimonianze'",
        )
      ).rows[0].to_path,
      "/fede-in-azione",
    );
  } finally {
    await db.close();
  }
});
