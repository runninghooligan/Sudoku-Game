import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const configPath = resolve(projectRoot, "dist/server/wrangler.json");
const config = JSON.parse(await readFile(configPath, "utf8"));
const database = config.d1_databases?.find(({ binding }) => binding === "DB");
const placeholderDatabaseId = "00000000-0000-4000-8000-000000000000";
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

if (
  !database?.database_id ||
  database.database_id === placeholderDatabaseId ||
  !uuidPattern.test(database.database_id)
) {
  throw new Error(
    "The built Worker has no production D1 ID for binding DB. Set CLOUDFLARE_D1_DATABASE_ID in the build environment and rebuild.",
  );
}

const wranglerPath = resolve(projectRoot, "node_modules/wrangler/bin/wrangler.js");
const result = spawnSync(
  process.execPath,
  [wranglerPath, "deploy", "--config", configPath],
  { cwd: projectRoot, stdio: "inherit" },
);

if (result.error) throw result.error;
if (result.status === null) {
  throw new Error(`Wrangler was terminated by ${result.signal ?? "an unknown signal"}.`);
}
process.exitCode = result.status;
