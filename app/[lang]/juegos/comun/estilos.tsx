import React from 'react';

export const COLOR = ['#ff9f1c', '#45c4ff'] as const;

export const foco = 'outline-none focus-visible:ring-4 focus-visible:ring-white';
export const botonBase = `rounded-2xl font-extrabold transition-[background-color,transform] active:scale-[0.97] disabled:opacity-40 ${foco}`;
export const botonMenor = `rounded-xl bg-[#0b5d67] px-4 py-3 text-base font-bold active:bg-[#12808a] disabled:opacity-40 ${foco}`;
export const campo = 'w-full rounded-xl border-2 border-[#3a98a0] bg-[#04303a] px-4 py-3 text-lg text-white outline-none focus:border-white';

// --- Piezas del mando ---

export const Nombres = ({ etiqueta, valores, notas, cambiar }: { etiqueta: string; valores: [string, string]; notas?: [string, string]; cambiar: (n: [string, string]) => void }) => (
  <>
    {([0, 1] as const).map(i => (
      <label key={i} className="block font-bold" style={{ color: COLOR[i] }}>
        {etiqueta} {i + 1}
        <input
          className={`${campo} mt-1`}
          value={valores[i]}
          maxLength={16}
          placeholder="Nombre"
          onChange={ev => cambiar(i === 0 ? [ev.target.value, valores[1]] : [valores[0], ev.target.value])}
        />
        {notas && <span className="mt-1 block text-sm font-medium text-[#c6e9ec]">{notas[i]}</span>}
      </label>
    ))}
  </>
);

export const Selector = ({ etiqueta, valor, opciones, cambiar }: { etiqueta: string; valor: number; opciones: [number, string][]; cambiar: (n: number) => void }) => (
  <label className="block font-bold">
    {etiqueta}
    <select className={`${campo} mt-1`} value={valor} onChange={ev => cambiar(Number(ev.target.value))}>
      {opciones.map(([v, texto]) => <option key={v} value={v}>{texto}</option>)}
    </select>
  </label>
);

export const QuienEmpieza = ({ nombres, primero, cambiar }: { nombres: [string, string]; primero: 0 | 1; cambiar: (i: 0 | 1) => void }) => (
  <fieldset>
    <legend className="font-bold">Empieza</legend>
    <div className="mt-1 grid grid-cols-2 gap-2">
      {([0, 1] as const).map(i => (
        <button key={i} aria-pressed={primero === i} onClick={() => cambiar(i)} className={`truncate rounded-xl px-3 py-3 font-bold ${foco} ${primero === i ? 'bg-white text-[#04303a]' : 'bg-[#0b5d67]'}`}>
          {nombres[i]}
        </button>
      ))}
    </div>
  </fieldset>
);

export const Desplegable = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <details className="rounded-2xl bg-[#084a55] p-4">
    <summary className={`cursor-pointer rounded font-bold ${foco}`}>{titulo}</summary>
    <div className="mt-4 grid gap-4">{children}</div>
  </details>
);

export const FinDePartida = ({ enCurso, terminar, reiniciar }: { enCurso: boolean; terminar: () => void; reiniciar: () => void }) => (
  <>
    {enCurso && <button className={botonMenor} onClick={() => window.confirm('¿Terminar la partida y mostrar el resultado?') && terminar()}>Terminar y mostrar el resultado</button>}
    <button className={botonMenor} onClick={() => window.confirm('¿Empezar de cero? Se borra el marcador.') && reiniciar()}>Empezar de cero</button>
  </>
);

export const PausaYDeshacer = ({ fase, enviando, puedeDeshacer, pausar, reanudar, deshacer }: { fase: string; enviando: boolean; puedeDeshacer: boolean; pausar: () => void; reanudar: () => void; deshacer: () => void }) => (
  <div className="grid grid-cols-2 gap-3">
    <button className={`${botonMenor} py-4`} disabled={enviando || (fase !== 'jugando' && fase !== 'pausa')} onClick={fase === 'pausa' ? reanudar : pausar}>
      {fase === 'pausa' ? 'Reanudar' : 'Pausa'}
    </button>
    <button className={`${botonMenor} py-4`} disabled={enviando || !puedeDeshacer} onClick={deshacer}>Deshacer</button>
  </div>
);

// Lo que recibe el mando de cada juego
export type PropsMando<E, O> = { e: E; ordenar: (o: O) => void; deshacer: () => void; enviando: boolean; puedeDeshacer: boolean };

// --- Piezas de la pantalla ---

// Ancho aproximado de un texto en letra gruesa, en veces su tamaño
export const anchoDe = (texto: string) =>
  Array.from(texto).reduce((n, c) => n + (/[MW@]/.test(c) ? 0.95 : /[A-ZÑÁÉÍÓÚ0-9]/.test(c) ? 0.74 : /[mw]/.test(c) ? 0.9 : /[ iíjl.,'1-]/.test(c) ? 0.32 : c.length > 1 ? 1.3 : 0.6), 0);

export const MarcadorEquipo = ({ i, nombre, puntos, activo = false }: { i: 0 | 1; nombre: string; puntos: number; activo?: boolean }) => (
  <div
    className={`flex min-w-0 max-w-full items-center gap-[1.2vw] rounded-full py-[0.8vh] transition-colors duration-500 ${i === 0 ? 'justify-self-start pl-[2.4vw] pr-[1vh]' : 'flex-row-reverse justify-self-end pl-[1vh] pr-[2.4vw]'}`}
    style={{ backgroundColor: activo ? COLOR[i] : '#084a55', color: activo ? '#04303a' : COLOR[i] }}
  >
    <span className="truncate font-extrabold leading-tight" style={{ fontSize: `min(4vh, ${(23 / Math.max(anchoDe(nombre), 1)).toFixed(2)}vw)` }}>{nombre}</span>
    <span className="grid h-[8vh] min-w-[8vh] shrink-0 place-items-center rounded-full bg-white px-[1.2vh] text-[5.4vh] font-extrabold tabular-nums leading-none text-[#04303a]">{puntos}</span>
  </div>
);

export const Cronometro = ({ segundos, total, corriendo }: { segundos: number; total: number; corriendo: boolean }) => {
  const apuro = corriendo && segundos <= 10;
  return (
    <svg viewBox="0 0 100 100" className="h-[17vh] w-[17vh]" role="img" aria-label={`${segundos} segundos`}>
      <circle cx={50} cy={50} r={44} fill="#063c47" stroke="#177580" strokeWidth={8} />
      <circle
        cx={50} cy={50} r={44} fill="none" stroke={apuro ? '#ff5c70' : '#fff'} strokeWidth={8} pathLength={100}
        strokeDasharray={`${Math.min(100, (segundos / total) * 100)} 100`} transform="rotate(-90 50 50)" className="transition-[stroke-dasharray] duration-1000 ease-linear"
      />
      <text x={50} y={64} textAnchor="middle" fontSize={40} fontWeight={800} fill={apuro ? '#ff5c70' : '#fff'} style={{ fontVariantNumeric: 'tabular-nums' }}>{segundos}</text>
    </svg>
  );
};

export const Confeti = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    {Array.from({ length: 70 }, (_, i) => (
      <span
        key={i}
        className="juego-confeti"
        style={{
          left: `${(i * 37) % 100}%`,
          width: 8 + (i % 4) * 3,
          height: 14 + (i % 3) * 5,
          background: ['#ff9f1c', '#45c4ff', '#ffd166', '#ffffff', '#3d9418'][i % 5],
          animationDuration: `${4 + (i % 7) * 0.6}s`,
          animationDelay: `-${(i * 0.53) % 7}s`,
          ['--dx' as string]: `${((i * 13) % 20) - 10}vw`,
          ['--giro' as string]: `${360 + (i % 5) * 180}deg`,
        }}
      />
    ))}
  </div>
);

export const Ganador = ({ ganador, nombres }: { ganador: 0 | 1 | null; nombres: [string, string] }) => (
  <div className="text-center font-extrabold">
    {ganador !== null && <p className="text-[min(5vh,3.2vw)] font-bold">Equipo ganador</p>}
    <p className="text-balance text-[min(15vh,9vw)] leading-none" style={{ color: ganador === null ? '#fff' : COLOR[ganador] }}>
      {ganador === null ? '¡Empate!' : nombres[ganador]}
    </p>
  </div>
);

export const ESTILOS_PANTALLA = `
html { overflow: hidden; }
@keyframes juego-latido { 50% { transform: scale(1.1); } }
@keyframes juego-entra { from { opacity: 0; transform: translateY(-0.35em) scale(0.9); } }
@keyframes juego-brota { from { opacity: 0; transform: scale(0.2) rotate(-25deg); } }
@keyframes juego-confeti { to { transform: translate3d(var(--dx), 112vh, 0) rotate(var(--giro)); } }
.juego-latido { animation: juego-latido 1.4s ease-in-out infinite; }
.juego-entra { animation: juego-entra 260ms cubic-bezier(0.2, 0.9, 0.3, 1.2); }
.juego-brota { display: inline-block; animation: juego-brota 420ms cubic-bezier(0.2, 0.9, 0.3, 1.4) backwards; }
.juego-confeti { position: absolute; top: -6vh; animation: juego-confeti linear infinite; }
.rosco-columnas { transition: grid-template-columns 700ms cubic-bezier(0.6, 0, 0.2, 1); }
@media (prefers-reduced-motion: reduce) {
  .juego-latido, .juego-entra, .juego-brota { animation: none; }
  .juego-confeti { display: none; }
  .rosco-columnas { transition: none; }
}`;
