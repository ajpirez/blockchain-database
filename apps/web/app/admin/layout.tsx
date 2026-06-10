'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAdminToken, getAdminToken } from '@/lib/api';
import { useEffect } from 'react';

const links = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/employees', label: 'Empleados' },
  { href: '/admin/reports', label: 'Reportes' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname === '/admin/login') return;
    if (!getAdminToken()) router.replace('/admin/login');
  }, [pathname, router]);

  if (pathname === '/admin/login') return children;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-700 bg-slate-900/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
          <h1 className="text-lg font-semibold">Asistencia Blockchain</h1>
          <nav className="flex gap-4 text-sm">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={pathname === link.href ? 'text-green-400' : 'text-slate-300 hover:text-white'}
              >
                {link.label}
              </Link>
            ))}
            <button
              onClick={() => {
                clearAdminToken();
                router.push('/admin/login');
              }}
              className="text-red-400 hover:text-red-300"
            >
              Salir
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-6">{children}</main>
    </div>
  );
}
