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

    const contractAddress = this.resolveContractAddress();
    if (contractAddress && this.wallet) {
      this.contract = this.createContract(contractAddress);
      this.logger.log(`Contract connected at ${contractAddress}`);
    }
  }

  private deploymentPath(): string {
    return path.resolve(process.cwd(), '../../packages/contracts/deployments/ganache.json');
  }

  private createContract(address: string): ethers.Contract {
    return new ethers.Contract(address, ABI, this.wallet);
  }

  private getContract(): ethers.Contract {
    const address = this.resolveContractAddress();
    if (!address) {
      throw new Error('CONTRACT_ADDRESS no configurado');
    }
    if (!this.contract || (this.contract.target as string).toLowerCase() !== address.toLowerCase()) {
      this.logger.warn(`Actualizando contrato: ${String(this.contract?.target ?? 'none')} → ${address}`);
      this.contract = this.createContract(address);
    }
    return this.contract;
  }

  private resolveContractAddress(): string | undefined {
    const deploymentPath = this.deploymentPath();
    if (fs.existsSync(deploymentPath)) {
      const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8')) as { address: string };
      return deployment.address;
    }

    return this.config.get<string>('CONTRACT_ADDRESS') || undefined;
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
    const tx = await this.getContract().checkIn(this.toBytes32(idHash));
    return tx.wait();
  }

  async checkOut(idHash: string) {
    const tx = await this.getContract().checkOut(this.toBytes32(idHash));
    return tx.wait();
  }

  async isActiveOnChain(idHash: string): Promise<boolean> {
    return this.getContract().activeEmployees(this.toBytes32(idHash));
  }

  async isInsideOnChain(idHash: string): Promise<boolean> {
    return this.getContract().isInside(this.toBytes32(idHash));
  }

  private getAdminContract(): ethers.Contract {
    const signer = this.adminWallet ?? this.wallet;
    return this.getContract().connect(signer) as ethers.Contract;
  }
}
