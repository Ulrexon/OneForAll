import React from 'react';
import { COLOR, Confeti, Cronometro, Ganador, MarcadorEquipo } from '../comun/estilos';
import { type Estado, ganador, rondaDe, rondasDe, total } from './juego';
import { TARJETAS } from './tarjetas';

const tamano = (texto: string) => `min(${texto.length <= 14 ? '24vh, 11vw' : texto.length <= 26 ? '19vh, 8.6vw' : '15vh, 6.8vw'})`;

const Reglas = ({ e }: { e: Estado }) => (
  <div className="w-full max-w-[84vw]">
    <h1 className="text-balance text-center text-[min(10vh,6vw)] font-extrabold leading-none [font-stretch:112%]">¿Quién lo tiene en la frente?</h1>
    <p className="mt-[3vh] text-balance text-center text-[min(4vh,2.6vw)] text-[#c6e9ec]">Uno se pone de espaldas a la pantalla y su equipo le ayuda a adivinar.{e.rondas > 1 && ' En cada ronda vuelven a salir las mismas tarjetas.'}</p>
    <ol className="mx-auto mt-[6vh] grid gap-[2vw]" style={{ gridTemplateColumns: `repeat(${e.rondas}, minmax(0, 1fr))`, maxWidth: `${28 * e.rondas}vw` }}>
      {rondasDe(e.rondas).map((r, i) => (
        <li key={r.nombre} className="rounded-3xl bg-[#084a55] p-[2.4vw]">
          <p className="text-[min(4.6vh,2.8vw)] font-extrabold leading-tight">{e.rondas > 1 && <span className="text-[#ff9f1c]">{i + 1}. </span>}{r.nombre}</p>
          <p className="mt-[1.5vh] text-[min(3.2vh,2vw)] leading-snug text-[#c6e9ec]">{r.regla}</p>
        </li>
      ))}
    </ol>
    <p className="mt-[5vh] text-center text-[min(5vh,3vw)] font-bold">
      <span style={{ color: COLOR[0] }}>{e.equipos[0].nombre}</span> contra <span style={{ color: COLOR[1] }}>{e.equipos[1].nombre}</span>
    </p>
  </div>
);

const Espera = ({ e }: { e: Estado }) => {
  const nueva = !e.cierre || e.cierre.motivo === 'ronda';
  const n = e.acertadas.length;
  return (
    <div className="grid justify-items-center gap-[3vh] text-center">
      {e.cierre && (
        <div className="juego-entra">
          <p className="text-[min(5vh,3.2vw)] font-bold">
            {e.cierre.motivo === 'tiempo' ? '¡Tiempo! ' : '¡Ronda completada! '}
            <span style={{ color: COLOR[e.cierre.equipo] }}>{e.equipos[e.cierre.equipo].nombre}</span>: {n === 1 ? '1 acierto' : `${n} aciertos`}
          </p>
          {n > 0 && <p className="mx-auto mt-[1vh] line-clamp-2 max-w-[80vw] text-balance text-[min(3.2vh,2vw)] text-[#c6e9ec]">{e.acertadas.map(i => TARJETAS[i].texto).join(', ')}</p>}
        </div>
      )}
      <div>
        {e.rondas > 1 && <p className="text-[min(5vh,3vw)] font-bold text-[#c6e9ec]">Ronda {e.ronda + 1}</p>}
        <p className={`font-extrabold leading-none ${nueva ? 'text-[min(14vh,8.4vw)]' : 'text-[min(9vh,5.6vw)]'}`}>{rondaDe(e).nombre}</p>
        {nueva && <p className="mt-[2vh] max-w-[80vw] text-balance text-[min(4.4vh,2.8vw)]">{rondaDe(e).regla}</p>}
      </div>
      <p className="text-[min(6vh,3.8vw)] font-bold">Turno de <span style={{ color: COLOR[e.turno] }}>{e.equipos[e.turno].nombre}</span></p>
    </div>
  );
};

const Final = ({ e }: { e: Estado }) => (
  <div className="grid justify-items-center gap-[5vh]">
    <Ganador ganador={ganador(e)} nombres={[e.equipos[0].nombre, e.equipos[1].nombre]} />
    <table className="text-center text-[min(4.4vh,2.8vw)] font-bold tabular-nums">
      <thead className="text-[min(3vh,2vw)] text-[#c6e9ec]">
        <tr><th /> {rondasDe(e.rondas).map(r => <th key={r.nombre} className="px-[1.6vw] pb-[1vh] font-semibold">{r.nombre}</th>)}<th className="px-[1.6vw] pb-[1vh] font-semibold">Total</th></tr>
      </thead>
      <tbody>
        {e.equipos.map((q, i) => (
          <tr key={i} className="border-t-2 border-[#177580]">
            <th className="py-[1.2vh] pr-[2vw] text-left" style={{ color: COLOR[i] }}>{q.nombre}</th>
            {q.puntos.slice(0, e.rondas).map((p, k) => <td key={k}>{p}</td>)}
            <td className="text-[min(7vh,4.4vw)] font-extrabold leading-none">{total(q)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default function PantallaFrente({ e }: { e: Estado }) {
  if (e.fase === 'previa') return <div className="relative grid h-full place-items-center"><Reglas e={e} /></div>;
  const enTurno = e.fase === 'jugando' || e.fase === 'pausa';
  const ultima = enTurno ? e.acertadas[e.acertadas.length - 1] : undefined;
  const texto = TARJETAS[e.monton[0]]?.texto ?? '';

  return (
    <div className="relative flex h-full flex-col p-[3vh_2.5vw]">
      {e.fase === 'fin' && <Confeti />}
      <div className="grid h-[17vh] shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[2vw]">
        <MarcadorEquipo i={0} nombre={e.equipos[0].nombre} puntos={total(e.equipos[0])} activo={enTurno && e.turno === 0} />
        <div className="h-[17vh]">{enTurno && <Cronometro segundos={Math.ceil(e.tiempo / 1000)} total={e.duracion} corriendo={e.fase === 'jugando'} />}</div>
        <MarcadorEquipo i={1} nombre={e.equipos[1].nombre} puntos={total(e.equipos[1])} activo={enTurno && e.turno === 1} />
      </div>
      <div className="grid min-h-0 flex-1 place-items-center">
        {e.fase === 'espera' && <Espera e={e} />}
        {e.fase === 'fin' && <Final e={e} />}
        {e.fase === 'pausa' && <p className="text-[9vh] font-extrabold text-[#c6e9ec]">En pausa</p>}
        {e.fase === 'jugando' && (
          <div key={`${e.monton[0]}-${e.monton.length}`} className="juego-entra grid min-h-[46vh] w-full place-items-center rounded-[4vh] bg-white px-[3vw] text-[#04303a]" style={{ boxShadow: `0 0 0 1.4vh ${COLOR[e.turno]}` }}>
            <p className="text-balance text-center font-extrabold leading-[1.04]" style={{ fontSize: tamano(texto) }}>{texto}</p>
          </div>
        )}
      </div>
      {enTurno && (
        <div className="flex h-[11vh] shrink-0 items-end justify-between gap-[2vw] text-[min(4vh,2.5vw)] font-bold">
          <p>{e.rondas > 1 && `Ronda ${e.ronda + 1}: `}{rondaDe(e).nombre}</p>
          {ultima !== undefined && <p key={ultima} className="juego-entra min-w-0 truncate rounded-full bg-[#3d9418] px-[1em] py-[0.15em]">{TARJETAS[ultima].texto}</p>}
          <p className="shrink-0 text-[#c6e9ec]">{e.monton.length === 1 ? 'Queda 1' : `Quedan ${e.monton.length}`}</p>
        </div>
      )}
    </div>
  );
}
