import type { Metadata } from 'next';

// Herramienta interna: fuera de buscadores y del sitemap
export const metadata: Metadata = {
  title: 'Generador de calendario',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export default function GeneradorCalendarioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
