import React, { useState } from 'react';
import { COLOR, Desplegable, FinDePartida, Nombres, PausaYDeshacer, type PropsMando, QuienEmpieza, Selector, botonBase, botonMenor } from '../comun/estilos';
import { type Configuracion, type Estado, type Orden, ganador, rondaDe, total } from './juego';
import { TARJETAS } from './tarjetas';

const Preparar = ({ e, ordenar }: { e: Estado; ordenar: (o: Orden) => void }) => {
  const [config, setConfig] = useState<Configuracion>(() => ({
    nombres: e.equipos.map((q, i) => (q.nombre === `Equipo ${i + 1}` ? '' : q.nombre)) as [string, string],
    duracion: e.duracion,
    cuantas: e.cuantas,
    rondas: e.rondas,
    primero: e.turno,
  }));
  const cambiar = (parche: Partial<Configuracion>) => {
    const nueva = { ...config, ...parche };
    setConfig(nueva);
    ordenar({ tipo: 'configurar', config: nueva });
  };
  return (
    <div className="grid gap-5">
      <Nombres etiqueta="Equipo" valores={config.nombres} cambiar={nombres => cambiar({ nombres })} />
      <Selector etiqueta="Tiempo por turno" valor={config.duracion} opciones={[30, 45, 60, 90].map(d => [d, `${d} segundos`])} cambiar={duracion => cambiar({ duracion })} />
      <Selector etiqueta="Rondas" valor={config.rondas} opciones={[[1, 'Una: describir'], [2, 'Dos: describir y mímica'], [3, 'Tres: describir, una sola palabra y mímica']]} cambiar={n => cambiar({ rondas: n === 1 ? 1 : n === 2 ? 2 : 3 })} />
      <Selector etiqueta="Tarjetas" valor={config.cuantas} opciones={[[10, '10 (partida corta)'], [15, '15'], [20, '20'], [30, '30 (partida larga)']]} cambiar={cuantas => cambiar({ cuantas })} />
      <QuienEmpieza nombres={[config.nombres[0].trim() || 'Equipo 1', config.nombres[1].trim() || 'Equipo 2']} primero={config.primero} cambiar={primero => cambiar({ primero })} />
      <button onClick={() => ordenar({ tipo: 'empezar', config })} className={`${botonBase} bg-[#ff9f1c] py-5 text-2xl text-[#04303a]`}>Empezar partida</button>
      <Desplegable titulo={`Repasar las ${TARJETAS.length} tarjetas`}>
        <p className="text-sm text-[#c6e9ec]">En cada partida salen unas cuantas al azar, sin repetir las ya jugadas mientras queden nuevas.</p>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1 leading-snug">
          {TARJETAS.map(t => <li key={t.texto}>{t.texto}</li>)}
        </ul>
      </Desplegable>
    </div>
  );
};

export default function MandoFrente({ e, ordenar, deshacer, enviando, puedeDeshacer }: PropsMando<Estado, Orden>) {
  if (e.fase === 'previa') return <Preparar e={e} ordenar={ordenar} />;
  const enTurno = e.fase === 'jugando' || e.fase === 'pausa';
  const carta = TARJETAS[e.monton[0]];
  const gana = e.fase === 'fin' ? ganador(e) : null;

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        {e.equipos.map((q, i) => (
          <div key={i} className={`flex items-center justify-between gap-2 rounded-2xl bg-[#084a55] p-3 ${e.fase !== 'fin' && e.turno === i ? 'ring-2 ring-inset' : ''}`} style={{ ['--tw-ring-color' as string]: COLOR[i] }}>
            <span className="min-w-0 truncate font-bold" style={{ color: COLOR[i] }}>{q.nombre}</span>
            <span className="text-3xl font-extrabold tabular-nums">{total(q)}</span>
          </div>
        ))}
      </div>

      {e.fase === 'fin' && <p className="rounded-2xl bg-white p-5 text-3xl font-extrabold text-[#04303a]">{gana === null ? '¡Empate!' : `Equipo ganador: ${e.equipos[gana].nombre}`}</p>}

      {e.fase !== 'fin' && (
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-bold">{e.rondas > 1 && `Ronda ${e.ronda + 1}: `}{rondaDe(e).nombre}</p>
          <p className="shrink-0 text-[#c6e9ec]">Quedan {e.monton.length}</p>
        </div>
      )}

      {e.fase === 'espera' && (
        <>
          <div className="rounded-2xl bg-white p-5 text-[#04303a]">
            {e.cierre && <p className="font-bold text-[#0e6c6b]">{e.equipos[e.cierre.equipo].nombre}: {e.acertadas.length} en este turno</p>}
            <p className="mt-1 text-xl font-semibold leading-snug">{rondaDe(e).regla}</p>
            <p className="mt-3 leading-snug">Quien adivina se pone de espaldas a la pantalla. Cuando esté listo, da comienzo al turno.</p>
          </div>
          <button disabled={enviando} onClick={() => ordenar({ tipo: 'turno' })} className={`${botonBase} py-8 text-2xl text-[#04303a]`} style={{ backgroundColor: COLOR[e.turno] }}>Turno de {e.equipos[e.turno].nombre}</button>
        </>
      )}

      {enTurno && (
        <>
          <div className="rounded-2xl bg-white p-5 text-[#04303a]">
            <p className="flex items-baseline justify-between gap-3"><span className="font-bold text-[#0e6c6b]">{e.fase === 'pausa' ? 'En pausa' : 'Reloj en marcha'}</span><span className="text-3xl font-extrabold tabular-nums">{Math.ceil(e.tiempo / 1000)}</span></p>
            <p className="mt-1 grid min-h-[5.5rem] items-center text-3xl font-extrabold leading-tight">{carta.texto}</p>
          </div>
          <button disabled={enviando} onClick={() => ordenar({ tipo: 'acierto' })} className={`${botonBase} bg-[#3d9418] py-9 text-3xl`}>Acierto</button>
          <button disabled={enviando || e.monton.length < 2} onClick={() => ordenar({ tipo: 'pasa' })} className={`${botonBase} bg-[#0e6c6b] py-6 text-2xl`}>Pasar tarjeta</button>
          <p className="text-center text-sm text-[#c6e9ec]">Si alguien dice lo que pone, pasa la tarjeta.</p>
        </>
      )}

      <PausaYDeshacer fase={e.fase} enviando={enviando} puedeDeshacer={puedeDeshacer} deshacer={deshacer} pausar={() => ordenar({ tipo: 'pausa' })} reanudar={() => ordenar({ tipo: 'reanudar' })} />
      <Desplegable titulo="Tiempo y partida">
        {enTurno && (
          <div className="grid grid-cols-2 gap-3">
            <button className={botonMenor} disabled={enviando} onClick={() => ordenar({ tipo: 'ajustarTiempo', segundos: -10 })}>−10 s</button>
            <button className={botonMenor} disabled={enviando} onClick={() => ordenar({ tipo: 'ajustarTiempo', segundos: 10 })}>+10 s</button>
          </div>
        )}
        <FinDePartida enCurso={e.fase !== 'fin'} terminar={() => ordenar({ tipo: 'terminar' })} reiniciar={() => ordenar({ tipo: 'reiniciar' })} />
      </Desplegable>
    </div>
  );
}
