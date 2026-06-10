'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, saveAdminToken } from '@/lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const { accessToken } = await api<{ accessToken: string }>('/auth/admin', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      saveAdminToken(accessToken);
      router.push('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de login');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6">
      <form onSubmit={onSubmit} className="rounded-2xl border border-slate-700 bg-slate-800/80 p-8">
        <h1 className="mb-6 text-2xl font-bold">Admin</h1>
        <input
          className="mb-3 w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Usuario"
        />
        <input
          className="mb-4 w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Contraseña"
        />
        <button className="w-full rounded-lg bg-blue-500 py-3 font-semibold hover:bg-blue-400">Ingresar</button>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      </form>
    </main>
  );
}
