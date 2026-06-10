'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api, getAdminToken } from '@/lib/api';

interface Employee {
  rut: string;
  idHash: string;
  active: boolean;
  createdAt: string;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rut, setRut] = useState('');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const token = getAdminToken();
    if (!token) return;
    const list = await api<Employee[]>('/employees', {}, token);
    setEmployees(list);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function register(event: FormEvent) {
    event.preventDefault();
    const token = getAdminToken();
    if (!token) return;
    setMessage('');
    try {
      const result = await api<{ txHash: string }>(
        '/employees',
        { method: 'POST', body: JSON.stringify({ rut, pin }) },
        token,
      );
      setMessage(`Empleado registrado. Tx: ${result.txHash.slice(0, 12)}...`);
      setRut('');
      setPin('');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Error');
    }
  }

  async function deactivate(employeeRut: string) {
    const token = getAdminToken();
    if (!token) return;
    await api('/employees/deactivate', { method: 'POST', body: JSON.stringify({ rut: employeeRut }) }, token);
    await load();
  }

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Empleados</h2>
      <form onSubmit={register} className="mb-8 grid gap-3 rounded-xl border border-slate-700 bg-slate-800 p-6 md:grid-cols-3">
        <input
          className="rounded-lg border border-slate-600 bg-slate-900 px-4 py-2"
          placeholder="RUT"
          value={rut}
          onChange={(e) => setRut(e.target.value)}
        />
        <input
          className="rounded-lg border border-slate-600 bg-slate-900 px-4 py-2"
          placeholder="PIN inicial"
          type="password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
        />
        <button className="rounded-lg bg-green-500 py-2 font-semibold text-slate-900">Registrar on-chain</button>
      </form>
      {message && <p className="mb-4 text-sm text-slate-300">{message}</p>}
      <div className="overflow-hidden rounded-xl border border-slate-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900">
            <tr>
              <th className="p-3">RUT</th>
              <th className="p-3">Hash</th>
              <th className="p-3">Estado</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee) => (
              <tr key={employee.idHash} className="border-t border-slate-700">
                <td className="p-3">{employee.rut}</td>
                <td className="p-3 font-mono text-xs">{employee.idHash.slice(0, 16)}...</td>
                <td className="p-3">{employee.active ? 'Activo' : 'Inactivo'}</td>
                <td className="p-3">
                  {employee.active && (
                    <button
                      onClick={() => deactivate(employee.rut)}
                      className="text-red-400 hover:text-red-300"
                    >
                      Desactivar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
