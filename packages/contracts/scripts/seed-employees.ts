import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

const SAMPLE_EMPLOYEES = [
  "11111111-1",
  "22222222-2",
  "33333333-3",
];

function computeIdHash(rut: string, salt: string): string {
  const normalized = rut.replace(/\./g, "").replace(/-/g, "").toUpperCase();
  return ethers.keccak256(ethers.solidityPacked(["string", "string"], [normalized, salt]));
}

async function main() {
  const salt = process.env.ORG_SALT || "dev-salt-change-me";
  const deploymentPath = path.join(__dirname, "../deployments/ganache.json");

  if (!fs.existsSync(deploymentPath)) {
    throw new Error("Run deploy:ganache first");
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const registry = await ethers.getContractAt("AttendanceRegistry", deployment.address);

  for (const rut of SAMPLE_EMPLOYEES) {
    const idHash = computeIdHash(rut, salt);
    const active = await registry.activeEmployees(idHash);
    if (active) {
      console.log(`Already registered: ${rut} -> ${idHash}`);
      continue;
    }
    const tx = await registry.registerEmployee(idHash);
    await tx.wait();
    console.log(`Registered: ${rut} -> ${idHash}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
