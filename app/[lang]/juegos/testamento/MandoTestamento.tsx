import React, { useState } from 'react';
import { COLOR, Desplegable, FinDePartida, Nombres, PausaYDeshacer, type PropsMando, QuienEmpieza, Selector, botonBase, botonMenor } from '../comun/estilos';
import { type Configuracion, type Estado, type Indice, NOMBRE, type Orden, acertada, ganador, puntos, turnoDe, versiculoDe } from './juego';
import { type Testamento, VERSICULOS } from './versiculos';

const Preparar = ({ e, ordenar }: { e: Estado; ordenar: (o: Orden) => void }) => {
  const [config, setConfig] = useState<Configuracion>(() => ({
    nombres: e.nombres.map((n, i) => (n === `Equipo ${i + 1}` ? '' : n)) as [string, string],
    primero: e.primero,
    duracion: e.duracion,
    cuantos: e.cuantos,
  }));
  const cambiar = (parche: Partial<Configuracion>) => {
    const nueva = { ...config, ...parche };
    setConfig(nueva);
    ordenar({ tipo: 'configurar', config: nueva });
  };
  return (
    <div className="grid gap-5">
      <Nombres etiqueta="Equipo" valores={config.nombres} cambiar={nombres => cambiar({ nombres })} />
      <Selector etiqueta="Tiempo para responder" valor={config.duracion} opciones={[[10, '10 segundos'], [15, '15 segundos'], [20, '20 segundos'], [30, '30 segundos'], [0, 'Sin límite']]} cambiar={duracion => cambiar({ duracion })} />
      <Selector etiqueta="Versículos" valor={config.cuantos} opciones={[10, 16, 20, 30].map(n => [n, `${n} (${n / 2} para cada equipo)`])} cambiar={cuantos => cambiar({ cuantos })} />
      <QuienEmpieza nombres={[config.nombres[0].trim() || 'Equipo 1', config.nombres[1].trim() || 'Equipo 2']} primero={config.primero} cambiar={primero => cambiar({ primero })} />
      <button onClick={() => ordenar({ tipo: 'empezar', config })} className={`${botonBase} bg-[#ff9f1c] py-5 text-2xl text-[#04303a]`}>Empezar partida</button>
      <Desplegable titulo={`Repasar los ${VERSICULOS.length} versículos`}>
        <p className="text-sm text-[#c6e9ec]">Salen al azar, de más fácil a más difícil. Texto de la Reina-Valera de 1909.</p>
        <ul className="grid gap-3">
          {VERSICULOS.map(v => <li key={v.cita} className="leading-snug">{v.texto} <b>{v.cita}, {v.de}</b></li>)}
        </ul>
      </Desplegable>
    </div>
  );
};

export default function MandoTestamento({ e, ordenar, deshacer, enviando, puedeDeshacer }: PropsMando<Estado, Orden>) {
  if (e.fase === 'previa') return <Preparar e={e} ordenar={ordenar} />;
  const abierto = e.fase === 'jugando' || e.fase === 'pausa';
  const versiculo = versiculoDe(e);
  const turno = turnoDe(e);
  const gana = e.fase === 'fin' ? ganador(e) : null;

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        {([0, 1] as Indice[]).map(i => (
          <div key={i} className={`flex items-center justify-between gap-2 rounded-2xl bg-[#084a55] p-3 ${e.fase !== 'fin' && turno === i ? 'ring-2 ring-inset' : ''}`} style={{ ['--tw-ring-color' as string]: COLOR[i] }}>
            <span className="min-w-0 truncate font-bold" style={{ color: COLOR[i] }}>{e.nombres[i]}</span>
            <span className="text-3xl font-extrabold tabular-nums">{puntos(e, i)}</span>
          </div>
        ))}
      </div>

      {e.fase === 'fin' && <p className="rounded-2xl bg-white p-5 text-3xl font-extrabold text-[#04303a]">{gana === null ? '¡Empate!' : `Equipo ganador: ${e.nombres[gana]}`}</p>}

      {(abierto || e.fase === 'resuelta') && (
        <div className="rounded-2xl bg-white p-5 text-[#04303a]">
          <p className="flex items-baseline justify-between gap-3 font-bold text-[#0e6c6b]">
            <span>{e.pos + 1} de {e.lista.length}{e.fase === 'pausa' && ', en pausa'}</span>
            {abierto && e.duracion > 0 && <span className="text-3xl font-extrabold tabular-nums text-[#04303a]">{Math.ceil(e.tiempo / 1000)}</span>}
          </p>
          <p className="mt-1 text-lg font-semibold leading-snug">{versiculo.texto}</p>
          <p className="mt-3 text-2xl font-extrabold leading-tight">{NOMBRE[versiculo.de]}</p>
          <p className="mt-1 text-sm text-[#3c626a]">{versiculo.cita}</p>
        </div>
      )}

      {e.fase === 'espera' && <button disabled={enviando} onClick={() => ordenar({ tipo: 'siguiente' })} className={`${botonBase} bg-[#ff9f1c] py-10 text-2xl text-[#04303a]`}>Mostrar el primero</button>}

      {abierto && (
        <>
          <p className="text-center text-lg font-bold">¿Qué dice <span style={{ color: COLOR[turno] }}>{e.nombres[turno]}</span>?</p>
          <div className="grid grid-cols-2 gap-3">
            {(['antiguo', 'nuevo'] as Testamento[]).map(t => (
              <button key={t} disabled={enviando} onClick={() => ordenar({ tipo: 'responde', valor: t })} className={`${botonBase} bg-[#0e6c6b] px-2 py-9 text-2xl`}>{t === 'antiguo' ? 'Antiguo' : 'Nuevo'}</button>
            ))}
          </div>
        </>
      )}

      {e.fase === 'resuelta' && (
        <>
          <p className="text-center text-lg font-bold">{e.respuestas[e.pos] === null ? 'Se acabó el tiempo' : acertada(e) ? `Acierto de ${e.nombres[turno]}` : `Fallo de ${e.nombres[turno]}`}</p>
          <button disabled={enviando} onClick={() => ordenar({ tipo: 'siguiente' })} className={`${botonBase} bg-white py-8 text-2xl text-[#04303a]`}>{e.pos + 1 >= e.lista.length ? 'Ver el resultado' : 'Siguiente'}</button>
        </>
      )}

      <PausaYDeshacer fase={e.fase} enviando={enviando} puedeDeshacer={puedeDeshacer} deshacer={deshacer} pausar={() => ordenar({ tipo: 'pausa' })} reanudar={() => ordenar({ tipo: 'reanudar' })} />
      <Desplegable titulo="Tiempo y partida">
        {abierto && e.duracion > 0 && (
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
