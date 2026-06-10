import { expect } from "chai";
import { ethers } from "hardhat";
import { AttendanceRegistry } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("AttendanceRegistry", function () {
  let registry: AttendanceRegistry;
  let admin: HardhatEthersSigner;
  let registrar: HardhatEthersSigner;
  let other: HardhatEthersSigner;
  const employeeHash = ethers.keccak256(ethers.toUtf8Bytes("employee-1"));

  beforeEach(async function () {
    [admin, registrar, other] = await ethers.getSigners();
    const factory = await ethers.getContractFactory("AttendanceRegistry");
    registry = await factory.deploy(admin.address, registrar.address);
    await registry.waitForDeployment();
  });

  it("registers employee and allows check-in/out", async function () {
    await registry.connect(admin).registerEmployee(employeeHash);
    expect(await registry.activeEmployees(employeeHash)).to.equal(true);

    await expect(registry.connect(registrar).checkIn(employeeHash))
      .to.emit(registry, "CheckIn")
      .withArgs(employeeHash, (timestamp: bigint) => timestamp > 0n, registrar.address);

    expect(await registry.isInside(employeeHash)).to.equal(true);

    await expect(registry.connect(registrar).checkOut(employeeHash))
      .to.emit(registry, "CheckOut");

    expect(await registry.isInside(employeeHash)).to.equal(false);
  });

  it("rejects duplicate registration", async function () {
    await registry.connect(admin).registerEmployee(employeeHash);
    await expect(registry.connect(admin).registerEmployee(employeeHash)).to.be.revertedWithCustomError(
      registry,
      "EmployeeAlreadyRegistered",
    );
  });

  it("rejects check-in when already inside", async function () {
    await registry.connect(admin).registerEmployee(employeeHash);
    await registry.connect(registrar).checkIn(employeeHash);
    await expect(registry.connect(registrar).checkIn(employeeHash)).to.be.revertedWithCustomError(
      registry,
      "EmployeeAlreadyInside",
    );
  });

  it("rejects check-out when not inside", async function () {
    await registry.connect(admin).registerEmployee(employeeHash);
    await expect(registry.connect(registrar).checkOut(employeeHash)).to.be.revertedWithCustomError(
      registry,
      "EmployeeNotInside",
    );
  });

  it("rejects unauthorized registrar", async function () {
    await registry.connect(admin).registerEmployee(employeeHash);
    await expect(registry.connect(other).checkIn(employeeHash)).to.be.reverted;
  });

  it("deactivates employee and clears inside state", async function () {
    await registry.connect(admin).registerEmployee(employeeHash);
    await registry.connect(registrar).checkIn(employeeHash);
    await registry.connect(admin).deactivateEmployee(employeeHash);
    expect(await registry.activeEmployees(employeeHash)).to.equal(false);
    expect(await registry.isInside(employeeHash)).to.equal(false);
  });
});
