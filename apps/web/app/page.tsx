'use client';

import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';

export default function KioskPage() {
  const [rut, setRut] = useState('');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(action: 'check-in' | 'check-out') {
    setLoading(true);
    setMessage('');
    try {
      const result = await api<{ txHash: string; type: string }>(`/attendance/${action}`, {
        method: 'POST',
        body: JSON.stringify({ rut, pin }),
      });
      setMessage(`${result.type === 'CHECK_IN' ? 'Entrada' : 'Salida'} registrada. Tx: ${result.txHash.slice(0, 10)}...`);
      setPin('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Error');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center p-6">
      <div className="rounded-2xl border border-slate-700 bg-slate-800/80 p-8 shadow-2xl backdrop-blur">
        <p className="mb-2 text-sm uppercase tracking-widest text-green-400">Kiosko</p>
        <h1 className="mb-6 text-3xl font-bold">Control de asistencia</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3"
            placeholder="RUT (ej. 12345678-9)"
            value={rut}
            onChange={(e) => setRut(e.target.value)}
          />
          <input
            className="w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3"
            placeholder="PIN"
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => submit('check-in')}
              className="rounded-lg bg-green-500 px-4 py-3 font-semibold text-slate-900 hover:bg-green-400 disabled:opacity-50"
            >
              Entrada
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => submit('check-out')}
              className="rounded-lg bg-red-500 px-4 py-3 font-semibold text-white hover:bg-red-400 disabled:opacity-50"
            >
              Salida
            </button>
          </div>
        </form>
        {message && <p className="mt-4 rounded-lg bg-slate-900 p-3 text-sm text-slate-200">{message}</p>}
        <a href="/admin/login" className="mt-6 inline-block text-sm text-slate-400 hover:text-white">
          Panel administrador →
        </a>
      </div>
    </main>
  );
}
