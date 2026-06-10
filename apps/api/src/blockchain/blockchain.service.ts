import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import * as fs from 'fs';
import * as path from 'path';

const ABI = [
  'function registerEmployee(bytes32 idHash)',
  'function deactivateEmployee(bytes32 idHash)',
  'function checkIn(bytes32 idHash)',
  'function checkOut(bytes32 idHash)',
  'function activeEmployees(bytes32 idHash) view returns (bool)',
  'function isInside(bytes32 idHash) view returns (bool)',
];

@Injectable()
export class BlockchainService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainService.name);
  private provider!: ethers.JsonRpcProvider;
  private wallet!: ethers.Wallet;
  private contract!: ethers.Contract;
  private adminWallet!: ethers.Wallet;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const rpcUrl = this.config.get<string>('RPC_URL', 'http://127.0.0.1:7545');
    const privateKey = this.config.get<string>('PRIVATE_KEY');
    const contractAddress = this.resolveContractAddress();
    const mnemonic = this.config.get<string>('GANACHE_MNEMONIC');

    this.provider = new ethers.JsonRpcProvider(rpcUrl);

    if (privateKey) {
      this.wallet = new ethers.Wallet(privateKey, this.provider);
    } else if (mnemonic) {
      const registrar = ethers.HDNodeWallet.fromPhrase(mnemonic, undefined, "m/44'/60'/0'/0/1");
      this.wallet = new ethers.Wallet(registrar.privateKey, this.provider);
      const admin = ethers.HDNodeWallet.fromPhrase(mnemonic, undefined, "m/44'/60'/0'/0/0");
      this.adminWallet = new ethers.Wallet(admin.privateKey, this.provider);
    } else {
      this.logger.warn('No PRIVATE_KEY or GANACHE_MNEMONIC configured');
    }

    if (contractAddress && this.wallet) {
      this.contract = new ethers.Contract(contractAddress, ABI, this.wallet);
      this.logger.log(`Contract connected at ${contractAddress}`);
    }
  }

  private resolveContractAddress(): string | undefined {
    const fromEnv = this.config.get<string>('CONTRACT_ADDRESS');
    if (fromEnv) return fromEnv;

    const deploymentPath = path.resolve(process.cwd(), '../../packages/contracts/deployments/ganache.json');
    if (fs.existsSync(deploymentPath)) {
      const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8')) as { address: string };
      return deployment.address;
    }
    return undefined;
  }

  computeIdHash(rut: string): string {
    const salt = this.config.get<string>('ORG_SALT', 'dev-salt');
    const normalized = rut.replace(/\./g, '').replace(/-/g, '').toUpperCase();
    return ethers.keccak256(ethers.solidityPacked(['string', 'string'], [normalized, salt]));
  }

  toBytes32(idHash: string): string {
    return ethers.zeroPadValue(idHash, 32);
  }

  async registerEmployee(idHash: string) {
    return this.getAdminContract().registerEmployee(this.toBytes32(idHash));
  }

  async deactivateEmployee(idHash: string) {
    return this.getAdminContract().deactivateEmployee(this.toBytes32(idHash));
  }

  async checkIn(idHash: string) {
    const tx = await this.contract.checkIn(this.toBytes32(idHash));
    return tx.wait();
  }

  async checkOut(idHash: string) {
    const tx = await this.contract.checkOut(this.toBytes32(idHash));
    return tx.wait();
  }

  async isActiveOnChain(idHash: string): Promise<boolean> {
    return this.contract.activeEmployees(this.toBytes32(idHash));
  }

  async isInsideOnChain(idHash: string): Promise<boolean> {
    return this.contract.isInside(this.toBytes32(idHash));
  }

  private getAdminContract(): ethers.Contract {
    const signer = this.adminWallet ?? this.wallet;
    return this.contract.connect(signer) as ethers.Contract;
  }
}
