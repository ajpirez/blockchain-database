import { BadRequestException, Injectable } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { StoreService } from '../store/store.service';

@Injectable()
export class EmployeesService {
  constructor(
    private readonly store: StoreService,
    private readonly blockchain: BlockchainService,
    private readonly auth: AuthService,
  ) {}

  list() {
    return this.store.listEmployees().map((employee) => ({
      rut: employee.rut,
      idHash: employee.idHash,
      active: employee.active,
      createdAt: employee.createdAt,
    }));
  }

  async register(rut: string, pin: string) {
    if (this.store.findByRut(rut)) {
      throw new BadRequestException('Empleado ya registrado');
    }
    const idHash = this.blockchain.computeIdHash(rut);
    const pinHash = await this.auth.hashPin(pin);
    const tx = await this.blockchain.registerEmployee(idHash);
    await tx.wait();

    this.store.upsertEmployee({
      rut,
      idHash,
      pinHash,
      active: true,
      createdAt: new Date().toISOString(),
    });

    return { rut, idHash, txHash: tx.hash };
  }

  async deactivate(rut: string) {
    const employee = this.store.findByRut(rut);
    if (!employee) {
      throw new BadRequestException('Empleado no encontrado');
    }
    const tx = await this.blockchain.deactivateEmployee(employee.idHash);
    await tx.wait();
    this.store.setActive(rut, false);
    return { rut, idHash: employee.idHash, txHash: tx.hash };
  }
}
