import { test } from "node:test";
import assert from "node:assert/strict";
import {
  inspectSupabaseConfiguration,
  inspectSupabaseReadiness,
} from "../scripts/lib/supabase-readiness.mjs";
const publicEnv = {
  VITE_SUPABASE_URL: "https://test-project.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_private-test-sentinel",
};
const jwt = (claims) =>
  `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.fixture`;
test("readiness handles new public keys and legacy anon keys without returning credentials", () => {
  assert.equal(
    inspectSupabaseConfiguration(publicEnv).publicKeyType,
    "publishable",
  );
  const report = inspectSupabaseConfiguration({
    VITE_SUPABASE_URL: "https://test-project.supabase.co",
    VITE_SUPABASE_ANON_KEY: jwt({
      role: "anon",
      ref: "test-project",
      exp: Date.now() / 1000 + 3600,
    }),
  });
  assert.equal(report.publicKeyType, "legacy-anon");
  assert.deepEqual(report.problems, []);
  assert.ok(
    !JSON.stringify(inspectSupabaseConfiguration(publicEnv)).includes(
      publicEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
    ),
  );
});
test("unsafe browser credentials fail before any network request", async () => {
  let called = false;
  for (const key of [
    "sb_secret_do-not-expose",
    jwt({ role: "service_role" }),
  ]) {
    const result = await inspectSupabaseReadiness(
      { ...publicEnv, VITE_SUPABASE_PUBLISHABLE_KEY: key },
      {
        resolveDns: async () => {
          called = true;
        },
        fetcher: async () => {
          called = true;
        },
      },
    );
    assert.equal(result.readyForPublicRead, false);
    assert.equal(called, false);
    assert.equal(result.configuration.publicKeyType, "unsafe");
    assert.ok(!JSON.stringify(result).includes(key));
  }
});
test("DNS failure is distinguished from missing configuration and never diagnosed as a paused project", async () => {
  const result = await inspectSupabaseReadiness(publicEnv, {
    resolveDns: async (host) => {
      if (host !== "supabase.com")
        throw Object.assign(new Error("private-host"), { code: "ENOTFOUND" });
    },
    fetcher: async () => {
      throw new Error("must not fetch");
    },
  });
  assert.equal(result.network.projectDnsResolved, false);
  assert.equal(result.network.controlDnsResolved, true);
  assert.equal(result.network.errorCode, "ENOTFOUND");
  assert.ok(!JSON.stringify(result).includes("private-host"));
  assert.equal(result.services.length, 0);
  assert.equal(result.backupVerified, false);
});
test("schema probes are GET requests limited to zero rows, and strip provider messages", async () => {
  const requests = [];
  const result = await inspectSupabaseReadiness(publicEnv, {
    resolveDns: async () => ["127.0.0.1"],
    fetcher: async (url, options) => {
      requests.push({ url, options });
      return new Response(
        JSON.stringify({
          code: "PGRST205",
          message: "sensitive-provider-detail",
        }),
        { status: 404 },
      );
    },
  });
  assert.ok(requests.length > 1);
  assert.ok(requests.every((r) => r.options.method === "GET"));
  assert.ok(
    requests
      .filter((r) => r.url.pathname.startsWith("/rest/"))
      .every((r) => r.url.searchParams.get("limit") === "0"),
  );
  assert.equal(result.readyForPublicRead, false);
  assert.equal(result.services[1].errorCode, "PGRST205");
  assert.ok(!JSON.stringify(result).includes("sensitive-provider-detail"));
  assert.ok(
    !JSON.stringify(result).includes(publicEnv.VITE_SUPABASE_PUBLISHABLE_KEY),
  );
});
test("successful public probes do not claim that administrative rights or backups are verified", async () => {
  const result = await inspectSupabaseReadiness(publicEnv, {
    resolveDns: async () => ["127.0.0.1"],
    fetcher: async () => new Response("[]", { status: 200 }),
  });
  assert.equal(result.readyForPublicRead, true);
  assert.equal(result.managementAccessVerified, false);
  assert.equal(result.backupVerified, false);
  assert.equal(result.mutationPerformed, false);
});

test("an empty publishable-key setting keeps the existing legacy configuration usable", async () => {
  const key = jwt({ role: "anon", ref: "test-project" });
  const observed = [];
  const result = await inspectSupabaseReadiness(
    {
      ...publicEnv,
      VITE_SUPABASE_PUBLISHABLE_KEY: "  ",
      VITE_SUPABASE_ANON_KEY: key,
    },
    {
      resolveDns: async () => ["127.0.0.1"],
      fetcher: async (url, options) => {
        observed.push(options.headers.apikey);
        return new Response("[]", { status: 200 });
      },
    },
  );
  assert.equal(result.readyForPublicRead, true);
  assert.ok(observed.every((value) => value === key));
});
