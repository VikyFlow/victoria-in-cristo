import { loadEnv } from "vite";
import { inspectSupabaseConfiguration } from "./lib/supabase-readiness.mjs";
const configuration = inspectSupabaseConfiguration({
  ...loadEnv("production", process.cwd(), ""),
  ...process.env,
});
if (
  !configuration.configured &&
  configuration.problems.every((p) =>
    ["project_url_missing", "public_key_missing"].includes(p),
  )
) {
  console.log("Build demo: backend non configurato.");
} else if (configuration.problems.length) {
  console.error(
    "Build interrotta: configurazione Supabase da correggere. Codici:",
    configuration.problems.join(", "),
  );
  process.exitCode = 1;
} else
  console.log(
    `Configurazione pubblica verificata (${configuration.publicKeyType}); nessun valore riservato stampato.`,
  );
