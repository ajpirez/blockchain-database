import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const GANACHE_MNEMONIC = process.env.GANACHE_MNEMONIC;

const ganacheAccounts = GANACHE_MNEMONIC
  ? { mnemonic: GANACHE_MNEMONIC }
  : undefined;

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  networks: {
    hardhat: {
      chainId: Number(process.env.CHAIN_ID || 1337),
    },
    ganache: {
      url: process.env.RPC_URL || "http://127.0.0.1:7545",
      chainId: Number(process.env.CHAIN_ID || 1337),
      accounts: ganacheAccounts,
    },
    org: {
      url: process.env.ORG_RPC_URL || "http://127.0.0.1:7545",
      chainId: Number(process.env.CHAIN_ID || 1337),
      accounts: ganacheAccounts,
    },
  },
};

export default config;
