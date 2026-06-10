import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Asistencia Blockchain',
  description: 'Sistema de entrada y salida con blockchain privada',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
