import React, { useState } from 'react';
import { COLOR, Desplegable, FinDePartida, Nombres, PausaYDeshacer, type PropsMando, Selector, botonBase, botonMenor } from '../comun/estilos';
import { ACERTIJOS } from './acertijos';
import { type Configuracion, type Estado, type Indice, type Orden, acertijoDe, ganador, puntos } from './juego';

const Preparar = ({ e, ordenar }: { e: Estado; ordenar: (o: Orden) => void }) => {
  const [config, setConfig] = useState<Configuracion>(() => ({
    nombres: e.nombres.map((n, i) => (n === `Equipo ${i + 1}` ? '' : n)) as [string, string],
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
      <Selector etiqueta="Tiempo para cada historia" valor={config.duracion} opciones={[[20, '20 segundos'], [30, '30 segundos'], [45, '45 segundos'], [60, '60 segundos'], [0, 'Sin límite']]} cambiar={duracion => cambiar({ duracion })} />
      <Selector etiqueta="Historias" valor={config.cuantos} opciones={[10, 15, 20, 25].map(n => [n, String(n)])} cambiar={cuantos => cambiar({ cuantos })} />
      <button onClick={() => ordenar({ tipo: 'empezar', config })} className={`${botonBase} bg-[#ff9f1c] py-5 text-2xl text-[#0a1030]`}>Empezar partida</button>
      <Desplegable titulo={`Repasar las ${ACERTIJOS.length} historias`}>
        <p className="text-sm text-[#c5ceff]">Salen al azar, de más fácil a más difícil.</p>
        <ul className="grid gap-3">
          {ACERTIJOS.map(a => <li key={a.respuesta} className="leading-snug"><span className="text-2xl">{a.emojis.join(' ')}</span><br /><b>{a.respuesta}</b> <span className="text-sm text-[#c5ceff]">({a.cita})</span></li>)}
        </ul>
      </Desplegable>
    </div>
  );
};

export default function MandoEmojis({ e, ordenar, deshacer, enviando, puedeDeshacer }: PropsMando<Estado, Orden>) {
  if (e.fase === 'previa') return <Preparar e={e} ordenar={ordenar} />;
  const abierto = e.fase === 'jugando' || e.fase === 'pausa';
  const acertijo = acertijoDe(e);
  const ultima = e.pos + 1 >= e.lista.length;
  const gana = e.fase === 'fin' ? ganador(e) : null;
  const dado = e.fase === 'resuelta' ? e.ganadores[e.pos] : undefined;

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        {([0, 1] as Indice[]).map(i => (
          <div key={i} className="flex items-center justify-between gap-2 rounded-2xl bg-[#16205a] p-3">
            <span className="min-w-0 truncate font-bold" style={{ color: COLOR[i] }}>{e.nombres[i]}</span>
            <span className="text-3xl font-extrabold tabular-nums">{puntos(e, i)}</span>
          </div>
        ))}
      </div>

      {e.fase === 'fin' && <p className="rounded-2xl bg-white p-5 text-3xl font-extrabold text-[#0a1030]">{gana === null ? '¡Empate!' : `Equipo ganador: ${e.nombres[gana]}`}</p>}

      {(abierto || e.fase === 'resuelta') && (
        <div className="rounded-2xl bg-white p-5 text-[#0a1030]">
          <p className="flex items-baseline justify-between gap-3 font-bold text-[#2a48c8]">
            <span>{e.pos + 1} de {e.lista.length}{e.fase === 'pausa' && ', en pausa'}</span>
            {abierto && e.duracion > 0 && <span className="text-3xl font-extrabold tabular-nums text-[#0a1030]">{Math.ceil(e.tiempo / 1000)}</span>}
          </p>
          <p className="mt-2 text-4xl leading-tight">{acertijo.emojis.join(' ')}</p>
          <p className="mt-3 text-3xl font-extrabold leading-tight">{acertijo.respuesta}</p>
          <p className="mt-1 text-sm text-[#4a5490]">{acertijo.cita}</p>
          <p className="mt-2 leading-snug"><b>Pista:</b> {acertijo.pista}</p>
        </div>
      )}

      {e.fase === 'espera' && <button disabled={enviando} onClick={() => ordenar({ tipo: 'siguiente' })} className={`${botonBase} bg-[#ff9f1c] py-10 text-2xl text-[#0a1030]`}>Mostrar la primera</button>}
      {e.fase === 'resuelta' && <button disabled={enviando} onClick={() => ordenar({ tipo: 'siguiente' })} className={`${botonBase} bg-white py-8 text-2xl text-[#0a1030]`}>{ultima ? 'Ver el resultado' : 'Siguiente'}</button>}

      {(abierto || e.fase === 'resuelta') && (
        <>
          {e.fase === 'resuelta' && <p className="text-center text-sm text-[#c5ceff]">Si te has equivocado, cambia aquí de quién es el punto.</p>}
          <div className="grid grid-cols-2 gap-3">
            {([0, 1] as Indice[]).map(i => (
              <button key={i} disabled={enviando || dado === i} onClick={() => ordenar({ tipo: 'punto', equipo: i })} className={`${botonBase} px-2 text-[#0a1030] ${abierto ? 'py-5 text-2xl' : 'py-2 text-lg'}`} style={{ backgroundColor: COLOR[i] }}>
                <span className="block text-sm font-bold">Punto para</span>
                <span className="block text-balance break-words leading-tight">{e.nombres[i]}</span>
              </button>
            ))}
          </div>
          <div className={`grid gap-3 ${abierto ? 'grid-cols-2' : ''}`}>
            {abierto && <button className={`${botonMenor} py-4`} disabled={enviando || e.pista} onClick={() => ordenar({ tipo: 'pista' })}>{e.pista ? 'Pista dada' : 'Dar pista'}</button>}
            <button className={`${botonMenor} ${abierto ? 'py-4' : ''}`} disabled={enviando || dado === null} onClick={() => ordenar({ tipo: 'punto', equipo: null })}>Nadie acierta</button>
          </div>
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
