"use client";

import dynamic from 'next/dynamic';

// Solo en el navegador: el estado inicial sale de localStorage y de la fecha actual
const Generador = dynamic(() => import('./Generador'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-100 text-sm text-slate-500">
      Cargando…
    </div>
  ),
});

export default function GeneradorCalendarioPage() {
  return <Generador />;
}
