import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const graphAdmin = process.env.GRAPH_ADMIN_URL || "http://127.0.0.1:8020";
const ipfsUrl = process.env.IPFS_URL || "http://127.0.0.1:5001";

spawnSync("node", ["scripts/prepare-manifest.js"], {
  cwd: path.resolve(__dirname, ".."),
  stdio: "inherit",
  shell: true,
});

const steps = [
  ["pnpm", "exec", "graph", "codegen"],
  ["pnpm", "exec", "graph", "build"],
  ["pnpm", "exec", "graph", "deploy", "--node", graphAdmin, "--ipfs", ipfsUrl, "--version-label", `v0.0.${Date.now()}`, "attendance"],
];

for (const args of steps) {
  const result = spawnSync(args[0], args.slice(1), {
    cwd: path.resolve(__dirname, ".."),
    stdio: "inherit",
    shell: true,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log("Subgraph deployed to", graphAdmin);
