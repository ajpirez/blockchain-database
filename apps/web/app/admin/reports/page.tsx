'use client';

import { useEffect, useState } from 'react';
import { api, getAdminToken } from '@/lib/api';

interface RecordRow {
  id: string;
  type: string;
  idHash: string;
  timestamp: number;
  txHash: string;
}

export default function ReportsPage() {
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = getAdminToken();
    if (!token) return;
    api<RecordRow[]>('/attendance/today', {}, token)
      .then(setRecords)
      .catch((err) => setError(err instanceof Error ? err.message : 'Error'));
  }, []);

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Reportes del día</h2>
      {error && <p className="mb-4 text-red-400">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-slate-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900">
            <tr>
              <th className="p-3">Hora</th>
              <th className="p-3">Tipo</th>
              <th className="p-3">ID Hash</th>
              <th className="p-3">Tx</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="border-t border-slate-700">
                <td className="p-3">{new Date(record.timestamp * 1000).toLocaleTimeString()}</td>
                <td className="p-3">{record.type}</td>
                <td className="p-3 font-mono text-xs">{record.idHash.slice(0, 16)}...</td>
                <td className="p-3 font-mono text-xs">{record.txHash.slice(0, 12)}...</td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr>
                <td colSpan={4} className="p-3 text-slate-400">
                  Sin registros indexados hoy (The Graph puede tardar unos segundos)
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
