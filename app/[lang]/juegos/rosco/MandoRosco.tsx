import React, { useState } from 'react';
import { COLOR, Desplegable, FinDePartida, Nombres, PausaYDeshacer, type PropsMando, QuienEmpieza, Selector, botonBase, botonMenor } from '../comun/estilos';
import { type Configuracion, type Estado, type EstadoLetra, type Indice, type Orden, contar, preguntaDe, resultadoFinal, segundos } from './juego';
import { LETRAS, PREGUNTAS } from './preguntas';

const FONDO_LETRA: Record<EstadoLetra, string> = { pendiente: 'bg-[#0e6c6b]', pasada: 'bg-transparent ring-1 ring-inset ring-[#84dbdc]', acierto: 'bg-[#3d9418]', fallo: 'bg-[#d3203a]' };
const DURACIONES = [120, 150, 180, 210, 240, 300, 360].map((d): [number, string] => [d, `${d} segundos (${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')})`]);

const TarjetaPregunta = ({ e, de }: { e: Estado; de: Indice }) => {
  const p = preguntaDe(e.jugadores[de]);
  return (
    <div className="rounded-2xl bg-white p-5 text-[#04303a]">
      <p className="font-bold text-[#0e6c6b]">{p.tipo === 'empieza' ? 'Empieza por la' : 'Contiene la'} {p.letra}</p>
      <p className="mt-1 text-[1.35rem] font-semibold leading-snug">{p.texto}</p>
      <p className="mt-3 text-4xl font-extrabold leading-tight">{p.respuesta}</p>
      <p className="mt-1 text-sm text-[#3c626a]">{p.cita}{p.acepta && ` · También vale: ${p.acepta}`}</p>
    </div>
  );
};

const Marcador = ({ e }: { e: Estado }) => (
  <div className="grid grid-cols-2 gap-3">
    {e.jugadores.map((j, i) => {
      const suTurno = e.fase !== 'fin' && i === (e.fase === 'espera' ? e.proximo : e.turno);
      return (
        <div key={i} className={`rounded-2xl bg-[#084a55] p-3 ${suTurno ? 'ring-2 ring-inset' : ''}`} style={{ ['--tw-ring-color' as string]: COLOR[i] }}>
          <p className="truncate font-bold" style={{ color: COLOR[i] }}>{j.nombre}</p>
          <p className="flex items-baseline justify-between text-3xl font-extrabold tabular-nums">
            {segundos(j.tiempo)}
            <span className="text-base font-bold text-[#c6e9ec]">{contar(j, 'acierto')} ✓ {contar(j, 'fallo')} ✗</span>
          </p>
          <div className="mt-2 grid grid-cols-9 gap-[3px]">
            {j.letras.map((l, k) => <span key={k} className={`grid aspect-square place-items-center rounded-full text-[10px] font-bold ${FONDO_LETRA[l]}`}>{LETRAS[k]}</span>)}
          </div>
        </div>
      );
    })}
  </div>
);

const Preparar = ({ e, ordenar }: { e: Estado; ordenar: (o: Orden) => void }) => {
  const [config, setConfig] = useState<Configuracion>(() => ({
    nombres: e.jugadores.map((j, i) => (j.nombre === `Participante ${i + 1}` ? '' : j.nombre)) as [string, string],
    duracion: e.duracion,
    primero: e.turno,
    intercambiados: e.jugadores[0].rosco === 1,
  }));
  const cambiar = (parche: Partial<Configuracion>) => {
    const nueva = { ...config, ...parche };
    setConfig(nueva);
    ordenar({ tipo: 'configurar', config: nueva });
  };

  return (
    <div className="grid gap-5">
      <Nombres
        etiqueta="Participante"
        valores={config.nombres}
        notas={config.intercambiados ? ['Juega el rosco 2', 'Juega el rosco 1'] : ['Juega el rosco 1', 'Juega el rosco 2']}
        cambiar={nombres => cambiar({ nombres })}
      />
      <button className={botonMenor} onClick={() => cambiar({ intercambiados: !config.intercambiados })}>Intercambiar los roscos</button>
      <Selector etiqueta="Tiempo para cada uno" valor={config.duracion} opciones={DURACIONES} cambiar={duracion => cambiar({ duracion })} />
      <QuienEmpieza nombres={[config.nombres[0].trim() || 'Participante 1', config.nombres[1].trim() || 'Participante 2']} primero={config.primero} cambiar={primero => cambiar({ primero })} />
      <button onClick={() => ordenar({ tipo: 'empezar', config })} className={`${botonBase} bg-[#ff9f1c] py-5 text-2xl text-[#04303a]`}>Empezar partida</button>
      <RepasoPreguntas />
    </div>
  );
};

const RepasoPreguntas = () => (
  <Desplegable titulo="Repasar las 50 preguntas">
    <p className="text-sm text-[#c6e9ec]">En cada letra, las dos preguntas son del mismo tipo y de la misma dificultad.</p>
    <ul className="grid gap-4">
      {PREGUNTAS.map(p => (
        <li key={p.letra} className="border-t border-[#3a98a0] pt-3">
          <p className="font-extrabold">{p.letra} <span className="text-sm font-medium text-[#c6e9ec]">{p.tipo === 'empieza' ? 'empieza por' : 'contiene'}, dificultad {p.nivel === 1 ? 'normal' : 'alta'}</span></p>
          {p.roscos.map((q, i) => (
            <p key={i} className="mt-1 leading-snug"><span className="text-[#84dbdc]">Rosco {i + 1}.</span> {q.texto} <b>{q.respuesta}</b> <span className="text-sm text-[#c6e9ec]">({q.cita})</span></p>
          ))}
        </li>
      ))}
    </ul>
  </Desplegable>
);

const Final = ({ e }: { e: Estado }) => {
  const { ganador, motivo } = resultadoFinal(e);
  return (
    <div className="grid gap-4">
      <div className="rounded-2xl bg-white p-5 text-[#04303a]">
        <p className="text-3xl font-extrabold">{ganador === null ? '¡Empate!' : `Gana ${e.jugadores[ganador].nombre}`}</p>
        {motivo && <p className="mt-1">{motivo}</p>}
      </div>
      {e.jugadores.map((j, i) => {
        const faltan = LETRAS.map((_, k) => k).filter(k => j.letras[k] === 'pendiente' || j.letras[k] === 'pasada');
        if (!faltan.length) return null;
        return (
          <div key={i} className="rounded-2xl bg-[#084a55] p-4">
            <p className="font-bold" style={{ color: COLOR[i] }}>Le quedaron a {j.nombre}</p>
            <ul className="mt-2 grid gap-2">
              {faltan.map(k => { const p = preguntaDe(j, k); return <li key={k} className="leading-snug"><b>{p.letra}.</b> {p.texto} <b>{p.respuesta}</b></li>; })}
            </ul>
          </div>
        );
      })}
    </div>
  );
};

const Jugar = ({ e, ordenar, deshacer, enviando, puedeDeshacer }: PropsMando<Estado, Orden>) => {
  const sinJuzgar = enviando || (e.fase !== 'jugando' && e.fase !== 'pausa');
  const j = e.jugadores[e.turno];
  const u = j.ultima;

  return (
    <div className="grid gap-4">
      <Marcador e={e} />
      {e.fase === 'fin' ? <Final e={e} /> : (
        <>
          {e.fase === 'espera' && u && (
            <p className="text-center text-lg">
              {u.resultado === 'pasa' && <>{j.nombre} ha pasado palabra</>}
              {u.resultado === 'tiempo' && <>A {j.nombre} se le ha acabado el tiempo</>}
              {u.resultado === 'fallo' && <>Era <b>{preguntaDe(j, u.letra).respuesta}</b></>}
              {u.resultado === 'acierto' && <>{j.nombre} ha completado su rosco</>}
            </p>
          )}
          <TarjetaPregunta e={e} de={e.fase === 'espera' ? e.proximo : e.turno} />
          {e.fase === 'espera' ? (
            <button disabled={enviando} onClick={() => ordenar({ tipo: 'turno' })} className={`${botonBase} py-8 text-2xl text-[#04303a]`} style={{ backgroundColor: COLOR[e.proximo] }}>
              Dar paso a {e.jugadores[e.proximo].nombre}
            </button>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button disabled={sinJuzgar} onClick={() => ordenar({ tipo: 'fallo' })} className={`${botonBase} bg-[#d3203a] py-8 text-2xl`}>Fallo</button>
                <button disabled={sinJuzgar} onClick={() => ordenar({ tipo: 'acierto' })} className={`${botonBase} bg-[#3d9418] py-8 text-2xl`}>Acierto</button>
              </div>
              <button disabled={sinJuzgar} onClick={() => ordenar({ tipo: 'pasa' })} className={`${botonBase} bg-[#0e6c6b] py-6 text-2xl`}>Pasapalabra</button>
            </>
          )}
        </>
      )}
      <PausaYDeshacer
        fase={e.fase} enviando={enviando} puedeDeshacer={puedeDeshacer} deshacer={deshacer}
        pausar={() => ordenar({ tipo: 'pausa' })} reanudar={() => ordenar({ tipo: 'reanudar' })}
      />
      <Desplegable titulo="Tiempo y partida">
        <button className={botonMenor} aria-pressed={e.mostrarPregunta} onClick={() => ordenar({ tipo: 'mostrarPregunta', valor: !e.mostrarPregunta })}>
          {e.mostrarPregunta ? 'Ocultar la pregunta en la pantalla' : 'Mostrar la pregunta en la pantalla'}
        </button>
        {e.fase !== 'fin' && ([0, 1] as Indice[]).map(i => (
          <div key={i} className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate font-bold" style={{ color: COLOR[i] }}>{e.jugadores[i].nombre}</span>
            <div className="flex shrink-0 gap-2">
              <button className={botonMenor} disabled={enviando} onClick={() => ordenar({ tipo: 'ajustarTiempo', jugador: i, segundos: -10 })}>−10 s</button>
              <button className={botonMenor} disabled={enviando} onClick={() => ordenar({ tipo: 'ajustarTiempo', jugador: i, segundos: 10 })}>+10 s</button>
            </div>
          </div>
        ))}
        <FinDePartida enCurso={e.fase !== 'fin'} terminar={() => ordenar({ tipo: 'terminar' })} reiniciar={() => ordenar({ tipo: 'reiniciar' })} />
      </Desplegable>
    </div>
  );
};

export default function MandoRosco(p: PropsMando<Estado, Orden>) {
  return p.e.fase === 'previa' ? <Preparar e={p.e} ordenar={p.ordenar} /> : <Jugar {...p} />;
}
