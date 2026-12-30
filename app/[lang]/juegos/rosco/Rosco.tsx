import React from 'react';
import { type EstadoLetra, type Jugador, contar, segundos } from './juego';
import { LETRAS } from './preguntas';

export const COLOR_JUGADOR = ['#ff9f1c', '#45c4ff'] as const;

const RELLENO: Record<EstadoLetra, string> = { pendiente: '#2a48c8', pasada: '#0a1030', acierto: '#15924f', fallo: '#d3203a' };

const R = 428;
const PUNTOS = LETRAS.map((_, i) => {
  const a = (i / LETRAS.length) * Math.PI * 2 - Math.PI / 2;
  // Redondeado para no arrastrar decimales infinitos al SVG
  return { x: Math.round(500 + R * Math.cos(a)), y: Math.round(500 + R * Math.sin(a)) };
});

type Props = { jugador: Jugador; color: string; activo: boolean; marcarLetra: boolean };

export default function Rosco({ jugador: j, color, activo, marcarLetra }: Props) {
  const s = segundos(j.tiempo);
  const apuro = activo && s <= 10 && s > 0;
  const aciertos = contar(j, 'acierto');
  const fallos = contar(j, 'fallo');
  const tamNombre = Math.min(84, 900 / Math.max(j.nombre.length, 1));

  return (
    <svg viewBox="0 0 1000 1000" className="h-full w-full" role="img" aria-label={`${j.nombre}: ${aciertos} aciertos, ${fallos} fallos, ${s} segundos`}>
      <circle cx={500} cy={500} r={352} fill="#111a4a" stroke={color} strokeWidth={activo ? 10 : 6} />
      <text x={500} y={345} textAnchor="middle" fill={color} fontSize={tamNombre} fontWeight={800}>{j.nombre}</text>
      <text x={500} y={585} textAnchor="middle" fill={apuro ? '#ff5c70' : '#fff'} fontSize={270} fontWeight={800} style={{ fontVariantNumeric: 'tabular-nums' }}>{s}</text>
      <g fontSize={74} fontWeight={800} textAnchor="middle">
        <circle cx={400} cy={690} r={54} fill={RELLENO.acierto} />
        <text x={400} y={716} fill="#fff">{aciertos}</text>
        <circle cx={600} cy={690} r={54} fill={RELLENO.fallo} />
        <text x={600} y={716} fill="#fff">{fallos}</text>
      </g>
      {PUNTOS.map(({ x, y }, i) => {
        const actual = marcarLetra && i === j.actual;
        const estado = j.letras[i];
        return (
          <g key={LETRAS[i]} transform={`translate(${x} ${y})`}>
            <g className={actual ? 'rosco-actual' : undefined}>
              <circle
                r={actual ? 56 : 48}
                fill={actual ? '#fff' : RELLENO[estado]}
                stroke={actual ? color : estado === 'pasada' ? '#8ea2ff' : 'none'}
                strokeWidth={actual ? 12 : 6}
              />
              <text y={21} textAnchor="middle" fontSize={60} fontWeight={800} fill={actual ? '#0a1030' : '#fff'}>{LETRAS[i]}</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
