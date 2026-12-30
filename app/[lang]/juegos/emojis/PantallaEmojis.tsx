import React from 'react';
import { COLOR, Confeti, Cronometro, Ganador, MarcadorEquipo } from '../comun/estilos';
import { type Estado, acertijoDe, ganador, puntos } from './juego';

export default function PantallaEmojis({ e }: { e: Estado }) {
  const abierto = e.fase === 'jugando' || e.fase === 'pausa';
  const acertijo = acertijoDe(e);
  const quien = e.fase === 'resuelta' ? e.ganadores[e.pos] : null;

  if (e.fase === 'previa') {
    return (
      <div className="grid h-full place-content-center gap-[4vh] text-center">
        <p className="text-[min(18vh,12vw)] leading-none" aria-hidden="true">🌊🚶‍♂️😱</p>
        <h1 className="text-[min(13vh,8vw)] font-extrabold leading-none [font-stretch:112%]">Emojis bíblicos</h1>
        <p className="mx-auto max-w-[76vw] text-balance text-[min(4.6vh,2.8vw)] text-[#c5ceff]">¿Qué historia de la Biblia cuentan los emojis? El punto es para el primer equipo que la diga.</p>
        <p className="text-[min(5vh,3vw)] font-bold"><span style={{ color: COLOR[0] }}>{e.nombres[0]}</span> contra <span style={{ color: COLOR[1] }}>{e.nombres[1]}</span></p>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col p-[3vh_2.5vw]">
      {e.fase === 'fin' && <Confeti />}
      <div className="grid h-[17vh] shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[2vw]">
        <MarcadorEquipo i={0} nombre={e.nombres[0]} puntos={puntos(e, 0)} activo={quien === 0} />
        <div className="h-[17vh]">{abierto && e.duracion > 0 && <Cronometro segundos={Math.ceil(e.tiempo / 1000)} total={e.duracion} corriendo={e.fase === 'jugando'} />}</div>
        <MarcadorEquipo i={1} nombre={e.nombres[1]} puntos={puntos(e, 1)} activo={quien === 1} />
      </div>

      <div className="grid min-h-0 flex-1 place-items-center">
        {e.fase === 'espera' && <p className="text-[min(14vh,9vw)] font-extrabold">¿Preparados?</p>}
        {e.fase === 'pausa' && <p className="text-[9vh] font-extrabold text-[#c5ceff]">En pausa</p>}
        {e.fase === 'fin' && <Ganador ganador={ganador(e)} nombres={e.nombres} />}
        {(e.fase === 'jugando' || e.fase === 'resuelta') && acertijo && (
          <div className="grid w-full justify-items-center gap-[4vh]">
            <p key={e.pos} className="flex justify-center gap-[1.4vw] leading-none transition-[font-size] duration-500" style={{ fontSize: `min(${e.fase === 'resuelta' ? 17 : 27}vh, ${76 / Math.max(acertijo.emojis.length, 4)}vw)` }}>
              {acertijo.emojis.map((x, i) => <span key={i} className="juego-brota" style={{ animationDelay: `${i * 220}ms` }}>{x}</span>)}
            </p>
            {e.fase === 'jugando' && <p className="grid h-[9vh] place-items-center text-[min(5vh,3.2vw)] font-semibold text-[#ffd166]">{e.pista && <span className="juego-entra">Pista: {acertijo.pista}</span>}</p>}
            {e.fase === 'resuelta' && (
              <div className="juego-entra text-center">
                <p className="mx-auto max-w-[90vw] text-balance text-[min(11vh,6.4vw)] font-extrabold leading-[1.05]">{acertijo.respuesta}</p>
                <p className="mt-[1.5vh] text-[min(4vh,2.6vw)] text-[#c5ceff]">{acertijo.cita}</p>
                <p className="mt-[2.5vh] text-[min(5.4vh,3.4vw)] font-bold" style={{ color: quien === null ? '#fff' : COLOR[quien] }}>{quien === null ? 'Nadie se lleva el punto' : `Punto para ${e.nombres[quien]}`}</p>
              </div>
            )}
          </div>
        )}
      </div>
      {e.fase !== 'fin' && e.fase !== 'espera' && <p className="h-[5vh] shrink-0 text-center text-[min(3.6vh,2.4vw)] font-bold tabular-nums text-[#c5ceff]">{e.pos + 1} de {e.lista.length}</p>}
    </div>
  );
}
