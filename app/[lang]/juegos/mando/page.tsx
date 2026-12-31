"use client";

import dynamic from 'next/dynamic';

// Solo en el navegador: la partida vive en localStorage y en la conexión entre pantalla y mando
const Mando = dynamic(() => import('../Mando'), {
  ssr: false,
  loading: () => <div className="fixed inset-0 z-[100] grid place-items-center bg-[#04303a] text-[#c6e9ec]">Cargando…</div>,
});

export default function PaginaMando() {
  return <Mando />;
}
