/**
 * Reset completo del stack local:
 * 1. Limpia empleados off-chain (store.json)
 * 2. Despliega contrato en Ganache
 * 3. Actualiza CONTRACT_ADDRESS en .env
 * 4. Resetea Postgres de graph-node (locale C) y reinicia el contenedor
 * 5. Crea y despliega el subgraph
 *
 * Requisitos: Ganache (:7545), Docker (graph-node + Postgres + IPFS)
 *
 * Uso: pnpm reset
 */
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const envPath = path.join(root, ".env");

loadEnv();

const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:7545";
const GRAPH_ADMIN_URL = process.env.GRAPH_ADMIN_URL || "http://127.0.0.1:8020";
const IPFS_URL = process.env.IPFS_URL || "http://127.0.0.1:5001";
const SUBGRAPH_NAME = process.env.SUBGRAPH_NAME || "attendance";
const GRAPH_NODE_CONTAINER = process.env.GRAPH_NODE_CONTAINER || "docker-graph-node-1";
const POSTGRES_CONTAINER = process.env.POSTGRES_CONTAINER || "04-teslo-shop-postgres-db-1";

function loadEnv() {
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

function sleep(ms) {
  spawnSync("powershell", ["-Command", `Start-Sleep -Milliseconds ${ms}`], {
    stdio: "ignore",
    shell: true,
  });
}

function log(step, message) {
  console.log(`\n[${step}] ${message}`);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? root,
    stdio: "inherit",
    shell: true,
    env: { ...process.env, ...options.env },
  });
  if (result.status !== 0 && !options.allowFail) {
    process.exit(result.status ?? 1);
  }
  return result.status === 0;
}

function runCapture(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: options.cwd ?? root,
    stdio: "pipe",
    shell: true,
    encoding: "utf8",
  });
}

async function rpcCall(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return response.json();
}

async function checkGanache() {
  log("1/6", "Verificando Ganache...");
  try {
    const data = await rpcCall(RPC_URL, {
      jsonrpc: "2.0",
      method: "eth_chainId",
      params: [],
      id: 1,
    });
    if (!data.result) throw new Error("sin respuesta");
    console.log("  Ganache OK (chainId", data.result + ")");
  } catch {
    console.error("Ganache no responde en", RPC_URL);
    console.error("Abre Ganache antes de ejecutar pnpm reset");
    process.exit(1);
  }
}

function resetStore() {
  log("2/6", "Limpiando empleados off-chain...");
  const storePath = path.join(root, "apps/api/data/store.json");
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  fs.writeFileSync(storePath, JSON.stringify({ employees: [] }, null, 2));
  console.log("  store.json vacío");
}

function deployContract() {
  log("3/6", "Compilando y desplegando contrato...");
  run("pnpm", ["--filter", "@attendance/contracts", "compile"]);
  run("pnpm", ["--filter", "@attendance/contracts", "deploy:ganache"]);

  const deploymentPath = path.join(root, "packages/contracts/deployments/ganache.json");
  if (!fs.existsSync(deploymentPath)) {
    console.error("No se generó deployments/ganache.json");
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  updateEnvContractAddress(deployment.address);
  console.log("  Contrato:", deployment.address, "(bloque", deployment.blockNumber + ")");
}

function updateEnvContractAddress(address) {
  if (!fs.existsSync(envPath)) {
    console.warn("  .env no encontrado, crea uno desde .env.example");
    return;
  }

  let content = fs.readFileSync(envPath, "utf8");
  if (/^CONTRACT_ADDRESS=.*/m.test(content)) {
    content = content.replace(/^CONTRACT_ADDRESS=.*/m, `CONTRACT_ADDRESS=${address}`);
  } else {
    content += `\nCONTRACT_ADDRESS=${address}\n`;
  }
  fs.writeFileSync(envPath, content);
  console.log("  .env actualizado (CONTRACT_ADDRESS)");
}

function resetGraphNodeDb() {
  log("4/6", "Reseteando Postgres de graph-node (locale C)...");

  run("docker", ["stop", GRAPH_NODE_CONTAINER], { allowFail: true });

  const sql = [
    "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'graph-node';",
    'DROP DATABASE IF EXISTS "graph-node";',
    "CREATE DATABASE \"graph-node\" WITH ENCODING 'UTF8' LC_COLLATE='C' LC_CTYPE='C' TEMPLATE template0;",
  ].join("\n");

  const psql = spawnSync(
    "docker",
    ["exec", "-i", POSTGRES_CONTAINER, "psql", "-U", "postgres"],
    { input: sql, stdio: ["pipe", "inherit", "inherit"], shell: true },
  );

  if (psql.status !== 0) {
    console.error("Falló el reset de Postgres. Verifica POSTGRES_CONTAINER en .env");
    console.error("Contenedor actual por defecto:", POSTGRES_CONTAINER);
    process.exit(1);
  }

  run("docker", ["start", GRAPH_NODE_CONTAINER]);
  waitForGraphNode();
}

function waitForGraphNode(maxAttempts = 45) {
  console.log("  Esperando graph-node...");
  for (let i = 0; i < maxAttempts; i++) {
    const response = spawnSync(
      "powershell",
      [
        "-Command",
        `try { (Invoke-WebRequest -Uri '${GRAPH_ADMIN_URL}' -UseBasicParsing -TimeoutSec 3).StatusCode } catch { if ($_.Exception.Response) { $_.Exception.Response.StatusCode.value__ } else { 0 } }`,
      ],
      { encoding: "utf8", shell: true },
    );
    const code = Number(response.stdout?.trim());
    // 405 = admin JSON-RPC up; 200 also OK
    if (code === 200 || code === 405) {
      console.log("  graph-node listo");
      sleep(5000);
      return;
    }
    sleep(2000);
  }
  console.error("graph-node no respondió a tiempo en", GRAPH_ADMIN_URL);
  process.exit(1);
}

function deploySubgraph() {
  log("5/6", "Preparando manifest del subgraph...");
  run("node", ["scripts/prepare-manifest.js"], { cwd: path.join(root, "subgraph") });

  log("6/6", "Creando y desplegando subgraph...");
  run("pnpm", ["exec", "graph", "create", "--node", GRAPH_ADMIN_URL, SUBGRAPH_NAME], {
    cwd: path.join(root, "subgraph"),
    allowFail: true,
  });

  run("pnpm", ["exec", "graph", "codegen"], { cwd: path.join(root, "subgraph") });
  run("pnpm", ["exec", "graph", "build"], { cwd: path.join(root, "subgraph") });
  run(
    "pnpm",
    [
      "exec",
      "graph",
      "deploy",
      "--node",
      GRAPH_ADMIN_URL,
      "--ipfs",
      IPFS_URL,
      "--version-label",
      `v1.${Date.now()}`,
      SUBGRAPH_NAME,
    ],
    { cwd: path.join(root, "subgraph") },
  );
}

async function verifySubgraph() {
  log("OK", "Verificando indexación (espera 15s)...");
  sleep(15000);

  const graphUrl = process.env.GRAPH_URL || `http://127.0.0.1:8000/subgraphs/name/${SUBGRAPH_NAME}`;

  try {
    const data = await rpcCall(graphUrl, {
      query: "{ _meta { block { number } hasIndexingErrors } }",
    });
    const block = data?.data?._meta?.block?.number;
    const errors = data?.data?._meta?.hasIndexingErrors;
    console.log(`  Subgraph sincronizado hasta bloque: ${block ?? "?"}`);
    console.log(`  Errores de indexación: ${errors ?? "?"}`);
  } catch (error) {
    console.log("  No se pudo verificar subgraph:", error.message);
  }

  console.log("\n========================================");
  console.log("Reset completo. Siguiente:");
  console.log("  pnpm api:dev   → http://localhost:3001");
  console.log("  pnpm web:dev   → http://localhost:3000");
  console.log("  Admin login    → credenciales en .env");
  console.log("========================================\n");
}

async function main() {
  console.log("Reset del stack blockchain + The Graph\n");

  await checkGanache();
  resetStore();
  deployContract();
  resetGraphNodeDb();
  deploySubgraph();
  await verifySubgraph();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
