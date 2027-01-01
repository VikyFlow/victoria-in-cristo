import { resolve4, resolve6 } from "node:dns/promises";
import { writeFile } from "node:fs/promises";
import { loadEnv } from "vite";
import { inspectSupabaseReadiness } from "./lib/supabase-readiness.mjs";
const env = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const resolveDns = async (host) => {
  try {
    return await resolve4(host);
  } catch (error) {
    if (["localhost", "127.0.0.1", "::1"].includes(host)) return [host];
    try {
      return await resolve6(host);
    } catch {
      throw error;
    }
  }
};
const report = await inspectSupabaseReadiness(env, {
  resolveDns,
  fetcher: fetch,
});
const output = JSON.stringify(report, null, 2) + "\n";
console.log(output);
if (process.argv.includes("--report"))
  await writeFile("docs/SUPABASE-READINESS.json", output, { mode: 0o600 });
process.exitCode = report.readyForPublicRead ? 0 : 2;
