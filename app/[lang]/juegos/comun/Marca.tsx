import React from 'react';
import Image from 'next/image';
import emblema from './emblema.png';
import logo from './logo.png';

// Logo de la iglesia en negativo, para fondos oscuros. Los juegos usan su color corporativo, #0e6c6b, y tonos de la misma familia
export const Logo = ({ className }: { className: string }) => <Image src={logo} alt="Església Rutlla, Girona" className={className} unoptimized priority />;

export const MarcaDeAgua = () => (
  <Image src={emblema} alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-[16vh] -right-[7vw] h-[92vh] w-auto max-w-none select-none opacity-[0.06]" unoptimized priority />
);
