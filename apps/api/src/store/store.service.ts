import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export interface StoredEmployee {
  rut: string;
  idHash: string;
  pinHash: string;
  active: boolean;
  createdAt: string;
}

interface StoreData {
  employees: StoredEmployee[];
}

@Injectable()
export class StoreService implements OnModuleInit {
  private readonly filePath = path.join(process.cwd(), 'data', 'store.json');
  private data: StoreData = { employees: [] };

  onModuleInit() {
    this.load();
  }

  private load() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(this.filePath)) {
      this.data = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as StoreData;
    } else {
      this.persist();
    }
  }

  private persist() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  findByRut(rut: string): StoredEmployee | undefined {
    const normalized = this.normalizeRut(rut);
    return this.data.employees.find((e) => this.normalizeRut(e.rut) === normalized);
  }

  findByIdHash(idHash: string): StoredEmployee | undefined {
    return this.data.employees.find((e) => e.idHash.toLowerCase() === idHash.toLowerCase());
  }

  listEmployees(): StoredEmployee[] {
    console.log(this.data.employees);
    return [...this.data.employees];
  }

  upsertEmployee(employee: StoredEmployee) {
    const normalized = this.normalizeRut(employee.rut);
    const index = this.data.employees.findIndex((e) => this.normalizeRut(e.rut) === normalized);
    if (index >= 0) {
      this.data.employees[index] = employee;
    } else {
      this.data.employees.push(employee);
    }
    this.persist();
  }

  setActive(rut: string, active: boolean) {
    const employee = this.findByRut(rut);
    if (!employee) return;
    employee.active = active;
    this.persist();
  }

  normalizeRut(rut: string): string {
    return rut.replace(/\./g, '').replace(/-/g, '').toUpperCase();
  }
}
