'use client';

import { useEffect, useState } from 'react';
import { api, getAdminToken } from '@/lib/api';

interface DashboardData {
  insideCount: number;
  inside: { rut: string; idHash: string }[];
  todayCount: number;
  today: { id: string; type: string; idHash: string; timestamp: number; txHash: string }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = getAdminToken();
    if (!token) return;
    api<DashboardData>('/attendance/dashboard', {}, token)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Error'));
  }, []);

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Dashboard</h2>
      {error && <p className="mb-4 text-red-400">{error}</p>}
      {data && (
        <>
          <div className="mb-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-6">
              <p className="text-sm text-slate-400">Personas dentro</p>
              <p className="text-4xl font-bold text-green-400">{data.insideCount}</p>
            </div>
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-6">
              <p className="text-sm text-slate-400">Registros hoy</p>
              <p className="text-4xl font-bold">{data.todayCount}</p>
            </div>
          </div>
          <section className="mb-8">
            <h3 className="mb-3 text-lg font-semibold">Dentro ahora</h3>
            <div className="overflow-hidden rounded-xl border border-slate-700">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900">
                  <tr>
                    <th className="p-3">RUT</th>
                    <th className="p-3">ID Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {data.inside.map((row) => (
                    <tr key={row.idHash} className="border-t border-slate-700">
                      <td className="p-3">{row.rut}</td>
                      <td className="p-3 font-mono text-xs">{row.idHash.slice(0, 18)}...</td>
                    </tr>
                  ))}
                  {data.inside.length === 0 && (
                    <tr>
                      <td className="p-3 text-slate-400" colSpan={2}>
                        Nadie dentro
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
