import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [admin, registrar] = await ethers.getSigners();

  console.log("Deploying with admin:", admin.address);
  console.log("Registrar wallet:", registrar.address);

  const AttendanceRegistry = await ethers.getContractFactory("AttendanceRegistry");
  const registry = await AttendanceRegistry.deploy(admin.address, registrar.address);
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  const deployTx = registry.deploymentTransaction();
  const blockNumber = deployTx?.blockNumber ?? 0;

  console.log("AttendanceRegistry deployed to:", address);
  console.log("Deploy block:", blockNumber);

  const deploymentsDir = path.join(__dirname, "../deployments");
  fs.mkdirSync(deploymentsDir, { recursive: true });

  const deployment = {
    address,
    blockNumber,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    admin: admin.address,
    registrar: registrar.address,
    deployedAt: new Date().toISOString(),
  };

  fs.writeFileSync(
    path.join(deploymentsDir, "ganache.json"),
    JSON.stringify(deployment, null, 2),
  );

  const artifact = await ethers.getContractFactory("AttendanceRegistry");
  const abiPath = path.join(deploymentsDir, "AttendanceRegistry.abi.json");
  fs.writeFileSync(abiPath, JSON.stringify(artifact.interface.formatJson(), null, 2));

  console.log("Deployment saved to deployments/ganache.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
