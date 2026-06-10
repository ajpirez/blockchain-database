import { BadRequestException, Injectable } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { GraphService } from '../graph/graph.service';
import { StoreService } from '../store/store.service';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly auth: AuthService,
    private readonly blockchain: BlockchainService,
    private readonly graph: GraphService,
    private readonly store: StoreService,
  ) {}

  async checkIn(rut: string, pin: string) {
    await this.auth.verifyEmployee(rut, pin);
    const employee = this.store.findByRut(rut);
    if (!employee) throw new BadRequestException('Empleado no encontrado');

    const inside = await this.blockchain.isInsideOnChain(employee.idHash);
    if (inside) throw new BadRequestException('Ya registraste entrada');

    const receipt = await this.blockchain.checkIn(employee.idHash);
    return {
      type: 'CHECK_IN',
      idHash: employee.idHash,
      txHash: receipt?.hash,
      timestamp: new Date().toISOString(),
    };
  }

  async checkOut(rut: string, pin: string) {
    await this.auth.verifyEmployee(rut, pin);
    const employee = this.store.findByRut(rut);
    if (!employee) throw new BadRequestException('Empleado no encontrado');

    const inside = await this.blockchain.isInsideOnChain(employee.idHash);
    if (!inside) throw new BadRequestException('No tienes entrada registrada');

    const receipt = await this.blockchain.checkOut(employee.idHash);
    return {
      type: 'CHECK_OUT',
      idHash: employee.idHash,
      txHash: receipt?.hash,
      timestamp: new Date().toISOString(),
    };
  }

  async getTodayRecords() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    try {
      const records = await this.graph.getRecordsSince(Math.floor(start.getTime() / 1000));
      return records.map((record) => ({
        id: record.id,
        type: record.type,
        idHash: record.employee.id,
        timestamp: Number(record.timestamp),
        txHash: record.txHash,
      }));
    } catch {
      return [];
    }
  }

  async getInside() {
    try {
      const insideHashes = await this.graph.getEmployeesInside();
      console.log({insideHashes});
      const employees = this.store.listEmployees().filter((e) => insideHashes.includes(e.idHash.toLowerCase()));
      console.log({employees});
      return employees.map((e) => ({ rut: e.rut, idHash: e.idHash }));
    } catch {
      const employees = this.store.listEmployees();
      const inside = [];
      for (const employee of employees) {
        if (await this.blockchain.isInsideOnChain(employee.idHash)) {
          inside.push({ rut: employee.rut, idHash: employee.idHash });
        }
      }
      return inside;
    }
  }

  async getDashboard() {
    const [today, inside] = await Promise.all([this.getTodayRecords(), this.getInside()]);
    return {
      insideCount: inside.length,
      inside,
      todayCount: today.length,
      today,
    };
  }
}
