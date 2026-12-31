import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], display: 'swap' });

// Las preguntas y respuestas viajan en estas páginas: fuera de buscadores y del sitemap
export const metadata: Metadata = {
  title: 'Juegos de la Iglesia Rutlla',
  robots: { index: false, follow: false },
};

export default function JuegosLayout({ children }: { children: React.ReactNode }) {
  return <div lang="es" className={archivo.className}>{children}</div>;
}
