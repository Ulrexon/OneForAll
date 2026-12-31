import React from 'react';

// Cada sistema dibuja los emojis con un ancho distinto (en Windows ocupan un tercio más que en Mac),
// así que se mide la fila en este ordenador y el tamaño sale de ahí
const medir = (fila: HTMLElement | null) => {
  if (!fila) return;
  const em = fila.offsetWidth / parseFloat(getComputedStyle(fila).fontSize);
  if (em > 0) fila.style.setProperty('--ancho', em.toFixed(3));
};

// `alto` y `ancho` son lo máximo que puede ocupar la fila, en vh y vw. Para cambiar de emojis hay que cambiar la `key`
export default function FilaEmojis({ emojis, alto, ancho, brotan = false }: { emojis: string[]; alto: number; ancho: number; brotan?: boolean }) {
  return (
    <span
      ref={medir}
      className="flex w-max shrink-0 gap-[0.1em] whitespace-nowrap leading-none transition-[font-size] duration-500"
      style={{ fontSize: `min(${alto}vh, calc(${ancho}vw / var(--ancho, ${(emojis.length * 1.5).toFixed(2)})))` }}
    >
      {emojis.map((x, i) => <span key={i} className={`shrink-0 ${brotan ? 'juego-brota' : ''}`} style={brotan ? { animationDelay: `${i * 220}ms` } : undefined}>{x}</span>)}
    </span>
  );
}
