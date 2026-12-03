import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

if (!databaseId || !uuidPattern.test(databaseId)) {
  throw new Error(
    "Set CLOUDFLARE_D1_DATABASE_ID to the UUID of your production D1 database before deploying.",
  );
}

const npmExecPath = process.env.npm_execpath;
if (!npmExecPath) {
  throw new Error("Run deployment with `npm run deploy`.");
}

const build = spawnSync(
  process.execPath,
  [npmExecPath, "run", "build"],
  { cwd: projectRoot, env: process.env, stdio: "inherit" },
);
if (build.error) throw build.error;
if (build.status === null) {
  throw new Error(`Build was terminated by ${build.signal ?? "an unknown signal"}.`);
}
if (build.status !== 0) process.exit(build.status);

const deploy = spawnSync(
  process.execPath,
  [resolve(projectRoot, "scripts/deploy-worker.mjs")],
  { cwd: projectRoot, stdio: "inherit" },
);
if (deploy.error) throw deploy.error;
if (deploy.status === null) {
  throw new Error(`Wrangler was terminated by ${deploy.signal ?? "an unknown signal"}.`);
}
process.exitCode = deploy.status;
