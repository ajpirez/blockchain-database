import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const deploymentPath = path.join(root, "packages/contracts/deployments/ganache.json");
const abiSource = path.join(root, "packages/contracts/artifacts/contracts/AttendanceRegistry.sol/AttendanceRegistry.json");
const abiDest = path.join(__dirname, "../abis/AttendanceRegistry.json");
const manifestPath = path.join(__dirname, "../subgraph.yaml");

if (!fs.existsSync(deploymentPath)) {
  console.error("Missing deployment file. Run: pnpm contracts:deploy");
  process.exit(1);
}

if (!fs.existsSync(abiSource)) {
  console.error("Missing contract artifact. Run: pnpm contracts:compile");
  process.exit(1);
}

const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
const artifact = JSON.parse(fs.readFileSync(abiSource, "utf8"));

fs.mkdirSync(path.dirname(abiDest), { recursive: true });
fs.writeFileSync(abiDest, JSON.stringify(artifact.abi, null, 2));

let manifest = fs.readFileSync(manifestPath, "utf8");
manifest = manifest.replace(
  /address: "0x[a-fA-F0-9]{40}"/,
  `address: "${deployment.address}"`,
);
manifest = manifest.replace(
  /startBlock: \d+/,
  `startBlock: ${Number(process.env.SUBGRAPH_START_BLOCK ?? deployment.blockNumber ?? 0)}`,
);

fs.writeFileSync(manifestPath, manifest);
console.log("Subgraph manifest updated:", deployment.address, "block", deployment.blockNumber);
