// Loopback-only test server. Authentication is intentionally stubbed; never deploy this file.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite();
const adminId = "00000000-0000-4000-8000-000000000001";
await db.exec(
  `CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE SCHEMA auth;CREATE SCHEMA storage;CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}');CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid(),bucket_id text,name text,metadata jsonb,created_at timestamptz DEFAULT now());ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;GRANT USAGE ON SCHEMA public,auth,storage TO anon,authenticated,service_role;`,
);
for (const file of [
  "supabase/migration.sql",
  "supabase/migrations/202612310001_editorial_platform.sql",
  "supabase/migrations/202612310002_integrity_and_taxonomy.sql",
  "supabase/migrations/202612310003_faith_in_action.sql",
  "supabase/seed-editorial.sql",
  "supabase/seed-reading-plan.sql",
  "supabase/seed-faith-in-action.sql",
])
  await db.exec(await readFile(file, "utf8"));
await db.exec(
  `INSERT INTO public.users(id,name,email,role) VALUES('${adminId}','Victoria Test','editor@example.test','admin');GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO anon,authenticated,service_role;`,
);
const user = {
  id: adminId,
  email: "editor@example.test",
  role: "authenticated",
  aud: "authenticated",
  app_metadata: {},
  user_metadata: { name: "Victoria Test" },
  created_at: new Date().toISOString(),
};
const token = `${Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: adminId, role: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url")}.fixture`;
let queue = Promise.resolve();
const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "http://localhost:4174");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PATCH,DELETE,OPTIONS",
  );
  res.setHeader("Access-Control-Expose-Headers", "Content-Range");
  if (req.method === "OPTIONS") {
    res.writeHead(204).end();
    return;
  }
  queue = queue
    .then(() => handle(req, res))
    .catch((error) => {
      res.writeHead(400, { "Content-Type": "application/json" }).end(
        JSON.stringify({
          code: error.code || "ERROR",
          message: error.message,
        }),
      );
    });
});
async function handle(req, res) {
  const url = new URL(req.url, "http://127.0.0.1:55321");
  const send = (data, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  if (url.pathname === "/health") return send({ ok: true });
  let body = "";
  for await (const chunk of req) body += chunk;
  if (body) body = JSON.parse(body);
  else body = {};
  if (url.pathname === "/auth/v1/token") {
    if (
      body.email !== "editor@example.test" ||
      body.password !== "fixture-password"
    )
      return send({ error: "invalid_grant" }, 400);
    return send({
      access_token: token,
      token_type: "bearer",
      expires_in: 3600,
      refresh_token: "fixture-refresh",
      user,
    });
  }
  if (url.pathname === "/auth/v1/user") return send(user);
  if (url.pathname === "/auth/v1/logout") return send({});
  const authenticated = req.headers.authorization === `Bearer ${token}`;
  await db.exec(
    `SET ROLE ${authenticated ? "authenticated" : "anon"};SELECT set_config('request.jwt.claim.sub','${authenticated ? adminId : ""}',false)`,
  );
  try {
    if (url.pathname === "/rest/v1/rpc/is_admin")
      return send(
        (await db.query("SELECT public.is_admin() AS value")).rows[0].value,
      );
    const table = url.pathname.split("/")[3];
    if (
      ![
        "articles",
        "videos",
        "users",
        "site_settings",
        "editorial_entries",
        "categories",
        "tags",
        "redirects",
        "article_versions",
        "audit_logs",
        "newsletter_subscribers",
      ].includes(table)
    )
      return send({ message: "Not found" }, 404);
    const filters = [];
    const values = [];
    for (const [key, val] of url.searchParams) {
      if (["select", "order", "limit", "offset", "on_conflict"].includes(key))
        continue;
      if (!/^[a-z_]+$/.test(key)) throw new Error("Invalid column");
      const dot = val.indexOf(".");
      const op = val.slice(0, dot),
        value = val.slice(dot + 1);
      const operators = { eq: "=", lte: "<=", gte: ">=" };
      if (!operators[op]) throw new Error("Invalid operator");
      values.push(value);
      filters.push(`"${key}" ${operators[op]} $${values.length}`);
    }
    const where = filters.length ? " WHERE " + filters.join(" AND ") : "";
    let rows;
    if (req.method === "GET") {
      let order = "";
      const sort = url.searchParams.get("order");
      if (sort && /^[a-z_]+\.(asc|desc)$/.test(sort)) {
        const [column, dir] = sort.split(".");
        order = ` ORDER BY "${column}" ${dir.toUpperCase()}`;
      }
      const limit = Math.min(
        Number(url.searchParams.get("limit") || 1000),
        1000,
      );
      rows = (
        await db.query(
          `SELECT * FROM public."${table}"${where}${order} LIMIT ${limit}`,
          values,
        )
      ).rows;
    } else if (req.method === "POST") {
      const object = Array.isArray(body) ? body[0] : body;
      const keys = Object.keys(object);
      if (!keys.every((k) => /^[a-z_]+$/.test(k)))
        throw new Error("Invalid column");
      const parameters = keys.map((k) => object[k]);
      let conflict = "";
      if (req.headers.prefer?.includes("resolution=merge-duplicates")) {
        const primary = keys.includes("id") ? "id" : "key";
        conflict =
          ` ON CONFLICT("${primary}") DO UPDATE SET ` +
          keys
            .filter((k) => k !== primary)
            .map((k) => `"${k}"=EXCLUDED."${k}"`)
            .join(",");
      }
      rows = (
        await db.query(
          `INSERT INTO public."${table}"(${keys.map((k) => `"${k}"`).join(",")}) VALUES(${keys.map((_, i) => `$${i + 1}`).join(",")})${conflict} RETURNING *`,
          parameters,
        )
      ).rows;
    } else if (req.method === "PATCH") {
      const keys = Object.keys(body);
      if (!keys.every((k) => /^[a-z_]+$/.test(k)))
        throw new Error("Invalid column");
      const assignments = keys.map((k) => {
        values.push(body[k]);
        return `"${k}"=$${values.length}`;
      });
      rows = (
        await db.query(
          `UPDATE public."${table}" SET ${assignments.join(",")}${where} RETURNING *`,
          values,
        )
      ).rows;
    } else throw new Error("Unsupported request");
    if (req.headers.accept?.includes("application/vnd.pgrst.object+json")) {
      if (rows.length !== 1)
        return send({ code: "PGRST116", message: "No row" }, 406);
      return send(rows[0]);
    }
    return send(rows);
  } finally {
    await db.exec("RESET ROLE");
  }
}
server.listen(55321, "127.0.0.1", () =>
  console.log("Supabase fixture with PostgreSQL ready"),
);
