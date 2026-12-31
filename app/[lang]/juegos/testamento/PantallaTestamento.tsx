import React from 'react';
import { COLOR, Confeti, Cronometro, Ganador, MarcadorEquipo } from '../comun/estilos';
import { type Estado, NOMBRE, acertada, ganador, puntos, turnoDe, versiculoDe } from './juego';
import type { Testamento } from './versiculos';

const tamano = (n: number) => `min(${n <= 45 ? '13vh, 7.4vw' : n <= 90 ? '10vh, 5.6vw' : '8vh, 4.5vw'})`;

const Opcion = ({ cual, e }: { cual: Testamento; e: Estado }) => {
  const resuelta = e.fase === 'resuelta';
  const buena = versiculoDe(e).de === cual;
  const elegida = e.respuestas[e.pos] === cual;
  const estilo = !resuelta ? 'bg-[#0b5d67]' : buena ? 'bg-[#3d9418]' : elegida ? 'bg-[#d3203a]' : 'bg-[#084a55] opacity-40';
  return <p className={`rounded-[2.4vh] px-[1vw] py-[2.6vh] text-center text-[min(5.4vh,3.3vw)] font-extrabold leading-tight ${estilo}`}>{resuelta && buena && '✓ '}{resuelta && elegida && !buena && '✗ '}{NOMBRE[cual]}</p>;
};

export default function PantallaTestamento({ e }: { e: Estado }) {
  if (e.fase === 'previa') {
    return (
      <div className="relative grid h-full place-content-center gap-[4vh] px-[5vw] text-center">
        <h1 className="text-balance text-[min(15vh,9vw)] font-extrabold leading-none [font-stretch:112%]">¿Antiguo o Nuevo Testamento?</h1>
        <p className="mx-auto max-w-[76vw] text-balance text-[min(4.6vh,2.8vw)] text-[#c6e9ec]">Sale un versículo y el equipo al que le toca dice de qué Testamento es. Un punto por acierto.</p>
        <p className="text-[min(5vh,3vw)] font-bold"><span style={{ color: COLOR[0] }}>{e.nombres[0]}</span> contra <span style={{ color: COLOR[1] }}>{e.nombres[1]}</span></p>
      </div>
    );
  }

  const abierto = e.fase === 'jugando' || e.fase === 'pausa';
  const versiculo = versiculoDe(e);
  const turno = turnoDe(e);
  const respuesta = e.respuestas[e.pos];
  const enJuego = abierto || e.fase === 'resuelta';

  return (
    <div className="relative flex h-full flex-col p-[3vh_2.5vw]">
      {e.fase === 'fin' && <Confeti />}
      <div className="grid h-[17vh] shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[2vw]">
        <MarcadorEquipo i={0} nombre={e.nombres[0]} puntos={puntos(e, 0)} activo={enJuego && turno === 0} />
        <div className="h-[17vh]">{abierto && e.duracion > 0 && <Cronometro segundos={Math.ceil(e.tiempo / 1000)} total={e.duracion} corriendo={e.fase === 'jugando'} />}</div>
        <MarcadorEquipo i={1} nombre={e.nombres[1]} puntos={puntos(e, 1)} activo={enJuego && turno === 1} />
      </div>

      <div className="grid min-h-0 flex-1 place-items-center">
        {e.fase === 'espera' && (
          <div className="text-center">
            <p className="text-[min(14vh,9vw)] font-extrabold leading-none">¿Preparados?</p>
            <p className="mt-[4vh] text-[min(6vh,3.8vw)] font-bold">Empieza <span style={{ color: COLOR[turno] }}>{e.nombres[turno]}</span></p>
          </div>
        )}
        {e.fase === 'pausa' && <p className="text-[9vh] font-extrabold text-[#c6e9ec]">En pausa</p>}
        {e.fase === 'fin' && <Ganador ganador={ganador(e)} nombres={e.nombres} />}
        {(e.fase === 'jugando' || e.fase === 'resuelta') && versiculo && (
          <div className="grid w-full justify-items-center gap-[2.5vh]">
            <blockquote key={e.pos} className="juego-entra max-w-[88vw] text-balance text-center font-bold leading-[1.12]" style={{ fontSize: tamano(versiculo.texto.length) }}>«{versiculo.texto.replace(/\.$/, '')}»</blockquote>
            <p className="grid min-h-[8vh] place-items-center text-center text-[min(5.4vh,3.4vw)] font-bold">
              {e.fase === 'resuelta'
                ? <span className="juego-entra"><span className="text-[#ffd166]">{versiculo.cita}</span>{'. '}{respuesta === null ? '¡Tiempo!' : acertada(e) ? `Punto para ${e.nombres[turno]}` : 'No era'}</span>
                : <span>Responde <span style={{ color: COLOR[turno] }}>{e.nombres[turno]}</span></span>}
            </p>
          </div>
        )}
      </div>

      {(e.fase === 'jugando' || e.fase === 'resuelta') && versiculo && (
        <div className="grid shrink-0 grid-cols-2 gap-[2.5vw]"><Opcion cual="antiguo" e={e} /><Opcion cual="nuevo" e={e} /></div>
      )}
      {enJuego && <p className="mt-[1.5vh] h-[5vh] shrink-0 text-center text-[min(3.6vh,2.4vw)] font-bold tabular-nums text-[#c6e9ec]">{e.pos + 1} de {e.lista.length}</p>}
    </div>
  );
}
