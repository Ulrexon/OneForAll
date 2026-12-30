import React from 'react';
import { COLOR, Confeti } from '../comun/estilos';
import Rosco from './Rosco';
import { type Estado, type Indice, type Jugador, preguntaDe, resultadoFinal } from './juego';

// La última palabra de cada participante, justo debajo de su rosco
const Palabra = ({ j, grande }: { j: Jugador; grande: boolean }) => {
  const u = j.ultima;
  if (!u) return null;
  const estilo = {
    acierto: 'bg-[#15924f] text-white',
    fallo: 'bg-[#d3203a] text-white',
    pasa: 'bg-[#2a48c8] text-white',
    tiempo: 'bg-white text-[#0a1030]',
  }[u.resultado];
  const texto = u.resultado === 'pasa' ? 'Pasapalabra' : u.resultado === 'tiempo' ? '¡Tiempo!' : preguntaDe(j, u.letra).respuesta;
  return (
    <p
      key={`${u.letra}-${u.resultado}`}
      className={`juego-entra rounded-full px-[1em] py-[0.18em] font-extrabold leading-tight ${estilo}`}
      style={{ fontSize: grande ? '6.2vh' : '3.4vh' }}
    >
      {texto}
    </p>
  );
};

const Pie = ({ e }: { e: Estado }) => {
  const j = e.jugadores[e.turno];
  if (e.fase === 'previa') {
    return <p className="text-[7vh] font-extrabold leading-none [font-stretch:115%]">El Rosco Bíblico</p>;
  }
  if (e.fase === 'fin') {
    const { ganador, motivo } = resultadoFinal(e);
    return (
      <div className="text-center">
        <p className="text-[7vh] font-extrabold leading-tight" style={{ color: ganador === null ? '#fff' : COLOR[ganador] }}>
          {ganador === null ? '¡Empate!' : `¡Gana ${e.jugadores[ganador].nombre}!`}
        </p>
        {motivo && <p className="text-[2.8vh] text-[#c5ceff]">{motivo}</p>}
      </div>
    );
  }
  if (e.fase === 'espera') {
    return (
      <p className="text-[5vh] font-bold">
        {e.proximo === e.turno && j.ultima ? 'Sigue' : 'Turno de'}{' '}
        <span style={{ color: COLOR[e.proximo] }}>{e.jugadores[e.proximo].nombre}</span>
      </p>
    );
  }
  if (e.fase === 'pausa') return <p className="text-[5vh] font-bold text-[#c5ceff]">En pausa</p>;

  const p = preguntaDe(j);
  return (
    <div className="flex max-w-[92vw] items-center gap-[2.5vw]">
      <p className="shrink-0 text-center font-extrabold leading-none" style={{ color: COLOR[e.turno] }}>
        <span className="block text-[2.8vh]">{p.tipo === 'empieza' ? 'Empieza por' : 'Contiene la'}</span>
        <span className="block text-[9vh]">{p.letra}</span>
      </p>
      {e.mostrarPregunta && <p className="text-balance text-[min(5.3vh,2.9vw)] font-semibold leading-[1.18]">{p.texto}</p>}
    </div>
  );
};

export default function PantallaRosco({ e }: { e: Estado }) {
  const iguales = e.fase === 'previa' || e.fase === 'fin';
  const columnas = iguales ? '1fr 1fr' : e.turno === 0 ? '2.1fr 1fr' : '1fr 2.1fr';

  return (
    <>
      {e.fase === 'fin' && <Confeti />}
      <div className="relative flex h-full flex-col px-[2vw] pt-[2vh]">
        <div className="rosco-columnas grid min-h-0 flex-1 gap-[2vw]" style={{ gridTemplateColumns: columnas }}>
          {([0, 1] as Indice[]).map(i => {
            const grande = iguales || i === e.turno;
            return (
              <section key={i} className={`flex min-h-0 min-w-0 flex-col transition-opacity duration-500 ${grande ? '' : 'opacity-75'}`}>
                <div className="min-h-0 flex-1">
                  <Rosco
                    jugador={e.jugadores[i]}
                    color={COLOR[i]}
                    activo={!iguales && i === e.turno}
                    marcarLetra={i === e.turno && (e.fase === 'jugando' || e.fase === 'pausa')}
                  />
                </div>
                <div className="flex h-[10vh] shrink-0 items-center justify-center">
                  {(!iguales || i === e.turno) && <Palabra j={e.jugadores[i]} grande={grande} />}
                </div>
              </section>
            );
          })}
        </div>
        <div className="flex h-[17vh] shrink-0 items-center justify-center"><Pie e={e} /></div>
      </div>
    </>
  );
}
