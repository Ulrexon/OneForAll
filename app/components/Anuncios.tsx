"use client";

import { usePathname } from 'next/navigation';

// Los juegos se proyectan en público: ahí no puede aparecer un anuncio encima
export default function Anuncios() {
  if (/^\/[a-z]{2}\/juegos(\/|$)/.test(usePathname())) return null;
  return (
    <script
      async
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1141041890300704"
      crossOrigin="anonymous"
    ></script>
  );
}
