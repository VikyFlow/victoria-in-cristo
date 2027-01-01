// Read-only diagnostics. Return only redacted metadata; never return environment values.
export function inspectSupabaseConfiguration(env) {
  const urlValue = env.VITE_SUPABASE_URL?.trim() || "";
  const publicSource = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
    ? "VITE_SUPABASE_PUBLISHABLE_KEY"
    : "VITE_SUPABASE_ANON_KEY";
  const key = env[publicSource]?.trim() || "";
  const problems = [];
  let parsed;
  try {
    parsed = new URL(urlValue);
    if (
      !["https:", "http:"].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash
    )
      problems.push("invalid_project_url");
    if (
      parsed.protocol === "http:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)
    )
      problems.push("insecure_project_url");
    if (/YOUR_PROJECT|xxxxx|example\.com/i.test(parsed.hostname))
      problems.push("placeholder_project_url");
  } catch {
    problems.push(urlValue ? "invalid_project_url" : "project_url_missing");
  }
  let publicKeyType = "missing";
  if (!key) problems.push("public_key_missing");
  else if (key.startsWith("sb_secret_")) {
    publicKeyType = "unsafe";
    problems.push("secret_key_in_browser_configuration");
  } else if (key.startsWith("sb_publishable_")) publicKeyType = "publishable";
  else if (key.split(".").length === 3) {
    try {
      const claims = JSON.parse(
        Buffer.from(key.split(".")[1], "base64url").toString("utf8"),
      );
      publicKeyType = claims.role === "anon" ? "legacy-anon" : "unsafe";
      if (claims.role !== "anon")
        problems.push("non_public_key_in_browser_configuration");
      if (typeof claims.exp === "number" && claims.exp < Date.now() / 1000)
        problems.push("expired_public_key");
      if (
        claims.ref &&
        parsed?.hostname.endsWith(".supabase.co") &&
        parsed.hostname !== `${claims.ref}.supabase.co`
      )
        problems.push("key_project_mismatch");
    } catch {
      publicKeyType = "invalid";
      problems.push("invalid_public_key");
    }
  } else {
    publicKeyType = "invalid";
    problems.push("unrecognized_public_key");
  }
  const dangerousBrowserVariables = Object.keys(env).filter(
    (name) =>
      name.startsWith("VITE_") &&
      env[name] &&
      /(SERVICE_ROLE|SECRET|PASSWORD|PRIVATE_KEY|DATABASE_URL)/i.test(name),
  );
  if (dangerousBrowserVariables.length)
    problems.push("server_secret_in_vite_variable");
  return {
    configured: Boolean(urlValue && key),
    publicUrlValid:
      Boolean(parsed) && !problems.some((p) => p.includes("project_url")),
    publicKeySource: publicSource,
    publicKeyType,
    serverSecretPresent: Boolean(
      env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    databaseConnectionPresent: Boolean(env.DATABASE_URL),
    siteUrlPresent: Boolean(env.SITE_URL),
    problems: [...new Set(problems)],
  };
}
const probes = [
  { name: "auth", path: "/auth/v1/health" },
  {
    name: "articles",
    path: "/rest/v1/articles?select=id,author_name,cover_alt&limit=0",
  },
  {
    name: "videos",
    path: "/rest/v1/videos?select=id,status,source,related_article_ids&limit=0",
  },
  {
    name: "editorial",
    path: "/rest/v1/editorial_entries?select=id,kind,status&limit=0",
  },
  { name: "settings", path: "/rest/v1/site_settings?select=key&limit=0" },
  { name: "redirects", path: "/rest/v1/redirects?select=from_path&limit=0" },
];
export async function inspectSupabaseReadiness(
  env,
  { resolveDns, fetcher, timeoutMs = 8000 } = {},
) {
  const configuration = inspectSupabaseConfiguration(env);
  const report = {
    checkedAt: new Date().toISOString(),
    readOnly: true,
    configuration,
    network: { checked: false },
    services: [],
    readyForPublicRead: false,
    readyForAdminValidation: false,
    managementAccessVerified: false,
    backupVerified: false,
    mutationPerformed: false,
    migrationStateVerified: false,
  };
  if (configuration.problems.length) return report;
  const base = new URL(env.VITE_SUPABASE_URL);
  const key = env[configuration.publicKeySource].trim();
  try {
    await resolveDns(base.hostname);
    report.network = { checked: true, projectDnsResolved: true };
  } catch (error) {
    let control = false;
    try {
      await resolveDns("supabase.com");
      control = true;
    } catch {}
    report.network = {
      checked: true,
      projectDnsResolved: false,
      controlDnsResolved: control,
      errorCode: [
        "ENOTFOUND",
        "ECONNREFUSED",
        "ETIMEOUT",
        "EAI_AGAIN",
      ].includes(error?.code)
        ? error.code
        : "DNS_ERROR",
    };
    return report;
  }
  report.services = await Promise.all(
    probes.map(async (probe) => {
      try {
        const response = await fetcher(new URL(probe.path, base), {
          method: "GET",
          headers: { apikey: key },
          signal: AbortSignal.timeout(timeoutMs),
        });
        let errorCode = null;
        if (!response.ok) {
          try {
            const body = await response.json();
            errorCode =
              typeof body.code === "string" &&
              /^[A-Z0-9_]{2,40}$/i.test(body.code)
                ? body.code
                : null;
          } catch {}
        }
        return {
          name: probe.name,
          ok: response.ok,
          status: response.status,
          errorCode,
        };
      } catch (error) {
        return {
          name: probe.name,
          ok: false,
          status: null,
          errorCode: ["TimeoutError", "AbortError"].includes(error?.name)
            ? "TIMEOUT"
            : "CONNECTION_FAILED",
        };
      }
    }),
  );
  report.readyForPublicRead = report.services.every((service) => service.ok);
  // Admin rights, Storage policies and backups require a separate authenticated staging check.
  return report;
}
