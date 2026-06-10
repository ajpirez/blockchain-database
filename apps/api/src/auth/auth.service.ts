import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { StoreService } from '../store/store.service';
import { BlockchainService } from '../blockchain/blockchain.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly store: StoreService,
    private readonly blockchain: BlockchainService,
  ) {}

  async verifyEmployee(rut: string, pin: string) {
    const employee = this.store.findByRut(rut);
    if (!employee || !employee.active) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    const valid = await bcrypt.compare(pin, employee.pinHash);
    if (!valid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    return this.jwt.sign({
      sub: employee.idHash,
      rut: employee.rut,
      role: 'employee',
    });
  }

  verifyAdmin(username: string, password: string) {
    const adminUser = this.config.get<string>('ADMIN_USERNAME', 'admin');
    const adminPass = this.config.get<string>('ADMIN_PASSWORD', 'admin123');
    if (username !== adminUser || password !== adminPass) {
      throw new UnauthorizedException('Admin inválido');
    }
    return this.jwt.sign({ sub: 'admin', role: 'admin' });
  }

  async hashPin(pin: string): Promise<string> {
    return bcrypt.hash(pin, 12);
  }
}
