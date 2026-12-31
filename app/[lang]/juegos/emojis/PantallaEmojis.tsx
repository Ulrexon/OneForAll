import React from 'react';
import { COLOR, Confeti, Cronometro, Ganador, MarcadorEquipo } from '../comun/estilos';
import FilaEmojis from './FilaEmojis';
import { type Estado, acertijoDe, ganador, puntos } from './juego';

export default function PantallaEmojis({ e }: { e: Estado }) {
  const abierto = e.fase === 'jugando' || e.fase === 'pausa';
  const acertijo = acertijoDe(e);
  const quien = e.fase === 'resuelta' ? e.ganadores[e.pos] : null;

  if (e.fase === 'previa') {
    return (
      <div className="relative grid h-full place-content-center gap-[4vh] text-center">
        <div className="flex justify-center" aria-hidden="true"><FilaEmojis emojis={['🌊', '🚶‍♂️', '😱']} alto={18} ancho={50} /></div>
        <h1 className="text-[min(13vh,8vw)] font-extrabold leading-none [font-stretch:112%]">Emojis bíblicos</h1>
        <p className="mx-auto max-w-[76vw] text-balance text-[min(4.6vh,2.8vw)] text-[#c6e9ec]">¿Qué historia de la Biblia cuentan los emojis? El punto es para el primer equipo que la diga.</p>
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
        {e.fase === 'pausa' && <p className="text-[9vh] font-extrabold text-[#c6e9ec]">En pausa</p>}
        {e.fase === 'fin' && <Ganador ganador={ganador(e)} nombres={e.nombres} />}
        {(e.fase === 'jugando' || e.fase === 'resuelta') && acertijo && (
          <div className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center gap-[4vh]">
            <FilaEmojis key={e.pos} emojis={acertijo.emojis} alto={e.fase === 'resuelta' ? 17 : 27} ancho={84} brotan />
            {e.fase === 'jugando' && <p className="grid h-[9vh] place-items-center text-[min(5vh,3.2vw)] font-semibold text-[#ffd166]">{e.pista && <span className="juego-entra">Pista: {acertijo.pista}</span>}</p>}
            {e.fase === 'resuelta' && (
              <div className="juego-entra text-center">
                <p className="mx-auto max-w-[90vw] text-balance text-[min(11vh,6.4vw)] font-extrabold leading-[1.05]">{acertijo.respuesta}</p>
                <p className="mt-[1.5vh] text-[min(4vh,2.6vw)] text-[#c6e9ec]">{acertijo.cita}</p>
                <p className="mt-[2.5vh] text-[min(5.4vh,3.4vw)] font-bold" style={{ color: quien === null ? '#fff' : COLOR[quien] }}>{quien === null ? 'Nadie se lleva el punto' : `Punto para ${e.nombres[quien]}`}</p>
              </div>
            )}
          </div>
        )}
      </div>
      {e.fase !== 'fin' && e.fase !== 'espera' && <p className="h-[5vh] shrink-0 text-center text-[min(3.6vh,2.4vw)] font-bold tabular-nums text-[#c6e9ec]">{e.pos + 1} de {e.lista.length}</p>}
    </div>
  );
}
