"use client";

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { COLOR_JUGADOR } from './Rosco';
import { Controlador, type VistaMando } from './controlador';
import { type Configuracion, type Estado, type EstadoLetra, type Indice, type Orden, contar, preguntaDe, resultadoFinal, segundos } from './juego';
import { LETRAS, PREGUNTAS } from './preguntas';
import { codigoValido } from './sala';
import { useDespierta } from './usarDespierta';

const CLAVE = 'rosco-mando';
const FONDO_LETRA: Record<EstadoLetra, string> = { pendiente: 'bg-[#2a48c8]', pasada: 'bg-transparent ring-1 ring-inset ring-[#8ea2ff]', acierto: 'bg-[#15924f]', fallo: 'bg-[#d3203a]' };
const DURACIONES = [120, 150, 180, 210, 240, 300, 360];

const foco = 'outline-none focus-visible:ring-4 focus-visible:ring-white';
const botonBase = `rounded-2xl font-extrabold transition-[background-color,transform] active:scale-[0.97] disabled:opacity-40 ${foco}`;
const botonMenor = `rounded-xl bg-[#1d2a72] px-4 py-3 text-base font-bold active:bg-[#283894] disabled:opacity-40 ${foco}`;
const campo = 'w-full rounded-xl border-2 border-[#3a4cb0] bg-[#0a1030] px-4 py-3 text-lg text-white outline-none focus:border-white';

const leerCodigo = () => {
  const deEnlace = window.location.hash.slice(1).toUpperCase();
  try {
    if (codigoValido(deEnlace)) {
      localStorage.setItem(CLAVE, deEnlace);
      return deEnlace;
    }
    const guardado = localStorage.getItem(CLAVE) ?? '';
    return codigoValido(guardado) ? guardado : null;
  } catch {
    return codigoValido(deEnlace) ? deEnlace : null;
  }
};

type Ordenar = (o: Orden) => void;

const TarjetaPregunta = ({ e, de }: { e: Estado; de: Indice }) => {
  const p = preguntaDe(e.jugadores[de]);
  return (
    <div className="rounded-2xl bg-white p-5 text-[#0a1030]">
      <p className="font-bold text-[#2a48c8]">{p.tipo === 'empieza' ? 'Empieza por la' : 'Contiene la'} {p.letra}</p>
      <p className="mt-1 text-[1.35rem] font-semibold leading-snug">{p.texto}</p>
      <p className="mt-3 text-4xl font-extrabold leading-tight">{p.respuesta}</p>
      <p className="mt-1 text-sm text-[#4a5490]">{p.cita}{p.acepta && ` · También vale: ${p.acepta}`}</p>
    </div>
  );
};

const Marcador = ({ e }: { e: Estado }) => (
  <div className="grid grid-cols-2 gap-3">
    {e.jugadores.map((j, i) => {
      const suTurno = e.fase !== 'fin' && i === (e.fase === 'espera' ? e.proximo : e.turno);
      return (
        <div key={i} className={`rounded-2xl bg-[#16205a] p-3 ${suTurno ? 'ring-2 ring-inset' : ''}`} style={{ ['--tw-ring-color' as string]: COLOR_JUGADOR[i] }}>
          <p className="truncate font-bold" style={{ color: COLOR_JUGADOR[i] }}>{j.nombre}</p>
          <p className="flex items-baseline justify-between text-3xl font-extrabold tabular-nums">
            {segundos(j.tiempo)}
            <span className="text-base font-bold text-[#c5ceff]">{contar(j, 'acierto')} ✓ {contar(j, 'fallo')} ✗</span>
          </p>
          <div className="mt-2 grid grid-cols-9 gap-[3px]">
            {j.letras.map((l, k) => <span key={k} className={`grid aspect-square place-items-center rounded-full text-[10px] font-bold ${FONDO_LETRA[l]}`}>{LETRAS[k]}</span>)}
          </div>
        </div>
      );
    })}
  </div>
);

const Preparar = ({ e, ordenar, enviando }: { e: Estado; ordenar: Ordenar; enviando: boolean }) => {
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
  const nombre = (i: Indice) => config.nombres[i].trim() || `Participante ${i + 1}`;

  return (
    <div className="grid gap-5">
      {([0, 1] as Indice[]).map(i => (
        <label key={i} className="block font-bold" style={{ color: COLOR_JUGADOR[i] }}>
          Participante {i + 1}
          <input
            className={`${campo} mt-1`}
            value={config.nombres[i]}
            maxLength={16}
            placeholder="Nombre"
            onChange={ev => cambiar({ nombres: (i === 0 ? [ev.target.value, config.nombres[1]] : [config.nombres[0], ev.target.value]) as [string, string] })}
          />
          <span className="mt-1 block text-sm font-medium text-[#c5ceff]">Juega el rosco {(i === 0) !== config.intercambiados ? '1' : '2'}</span>
        </label>
      ))}
      <button className={botonMenor} onClick={() => cambiar({ intercambiados: !config.intercambiados })}>Intercambiar los roscos</button>
      <label className="block font-bold">
        Tiempo para cada uno
        <select className={`${campo} mt-1`} value={config.duracion} onChange={ev => cambiar({ duracion: Number(ev.target.value) })}>
          {DURACIONES.map(d => <option key={d} value={d}>{d} segundos ({Math.floor(d / 60)}:{String(d % 60).padStart(2, '0')})</option>)}
        </select>
      </label>
      <fieldset>
        <legend className="font-bold">Empieza</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {([0, 1] as Indice[]).map(i => (
            <button key={i} aria-pressed={config.primero === i} onClick={() => cambiar({ primero: i })} className={`truncate rounded-xl px-3 py-3 font-bold ${foco} ${config.primero === i ? 'bg-white text-[#0a1030]' : 'bg-[#1d2a72]'}`}>
              {nombre(i)}
            </button>
          ))}
        </div>
      </fieldset>
      <button disabled={enviando} onClick={() => ordenar({ tipo: 'empezar', config })} className={`${botonBase} bg-[#ff9f1c] py-5 text-2xl text-[#0a1030]`}>Empezar partida</button>
      <RepasoPreguntas />
    </div>
  );
};

const RepasoPreguntas = () => (
  <details className="rounded-2xl bg-[#16205a] p-4">
    <summary className={`cursor-pointer rounded font-bold ${foco}`}>Repasar las 50 preguntas</summary>
    <p className="mt-2 text-sm text-[#c5ceff]">En cada letra, las dos preguntas son del mismo tipo y de la misma dificultad.</p>
    <ul className="mt-3 grid gap-4">
      {PREGUNTAS.map(p => (
        <li key={p.letra} className="border-t border-[#3a4cb0] pt-3">
          <p className="font-extrabold">{p.letra} <span className="text-sm font-medium text-[#c5ceff]">{p.tipo === 'empieza' ? 'empieza por' : 'contiene'}, dificultad {p.nivel === 1 ? 'normal' : 'alta'}</span></p>
          {p.roscos.map((q, i) => (
            <p key={i} className="mt-1 leading-snug"><span className="text-[#8ea2ff]">Rosco {i + 1}.</span> {q.texto} <b>{q.respuesta}</b> <span className="text-sm text-[#c5ceff]">({q.cita})</span></p>
          ))}
        </li>
      ))}
    </ul>
  </details>
);

const Volumen = ({ nombre, canal, valor, ordenar }: { nombre: string; canal: 'musica' | 'efectos'; valor: number; ordenar: Ordenar }) => {
  const poner = (d: number) => ordenar({ tipo: 'volumen', canal, valor: Math.min(1, Math.max(0, Math.round((valor + d) * 10) / 10)) });
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-bold">{nombre}</span>
      <div className="flex items-center gap-2">
        <button className={botonMenor} disabled={valor <= 0} onClick={() => poner(-0.1)} aria-label={`Bajar ${nombre.toLowerCase()}`}>−</button>
        <span className="w-14 text-center font-bold tabular-nums">{Math.round(valor * 100)} %</span>
        <button className={botonMenor} disabled={valor >= 1} onClick={() => poner(0.1)} aria-label={`Subir ${nombre.toLowerCase()}`}>+</button>
      </div>
    </div>
  );
};

const Ajustes = ({ e, ordenar }: { e: Estado; ordenar: Ordenar }) => (
  <details className="rounded-2xl bg-[#16205a] p-4">
    <summary className={`cursor-pointer rounded font-bold ${foco}`}>Sonido, tiempo y partida</summary>
    <div className="mt-4 grid gap-4">
      <Volumen nombre="Música" canal="musica" valor={e.volMusica} ordenar={ordenar} />
      <Volumen nombre="Efectos" canal="efectos" valor={e.volEfectos} ordenar={ordenar} />
      <button className={botonMenor} aria-pressed={e.mostrarPregunta} onClick={() => ordenar({ tipo: 'mostrarPregunta', valor: !e.mostrarPregunta })}>
        {e.mostrarPregunta ? 'Ocultar la pregunta en la pantalla' : 'Mostrar la pregunta en la pantalla'}
      </button>
      {e.fase !== 'previa' && e.fase !== 'fin' && ([0, 1] as Indice[]).map(i => (
        <div key={i} className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate font-bold" style={{ color: COLOR_JUGADOR[i] }}>{e.jugadores[i].nombre}</span>
          <div className="flex shrink-0 gap-2">
            <button className={botonMenor} onClick={() => ordenar({ tipo: 'ajustarTiempo', jugador: i, segundos: -10 })}>−10 s</button>
            <button className={botonMenor} onClick={() => ordenar({ tipo: 'ajustarTiempo', jugador: i, segundos: 10 })}>+10 s</button>
          </div>
        </div>
      ))}
      {e.fase !== 'previa' && e.fase !== 'fin' && (
        <button className={botonMenor} onClick={() => window.confirm('¿Terminar la partida y mostrar el resultado?') && ordenar({ tipo: 'terminar' })}>Terminar y mostrar el resultado</button>
      )}
      {e.fase !== 'previa' && (
        <button className={botonMenor} onClick={() => window.confirm('¿Empezar de cero? Se borra el marcador.') && ordenar({ tipo: 'reiniciar' })}>Empezar de cero</button>
      )}
    </div>
  </details>
);

const Final = ({ e }: { e: Estado }) => {
  const { ganador, motivo } = resultadoFinal(e);
  return (
    <div className="grid gap-4">
      <div className="rounded-2xl bg-white p-5 text-[#0a1030]">
        <p className="text-3xl font-extrabold">{ganador === null ? '¡Empate!' : `Gana ${e.jugadores[ganador].nombre}`}</p>
        {motivo && <p className="mt-1">{motivo}</p>}
      </div>
      {e.jugadores.map((j, i) => {
        const faltan = LETRAS.map((_, k) => k).filter(k => j.letras[k] === 'pendiente' || j.letras[k] === 'pasada');
        if (!faltan.length) return null;
        return (
          <div key={i} className="rounded-2xl bg-[#16205a] p-4">
            <p className="font-bold" style={{ color: COLOR_JUGADOR[i] }}>Le quedaron a {j.nombre}</p>
            <ul className="mt-2 grid gap-2">
              {faltan.map(k => { const p = preguntaDe(j, k); return <li key={k} className="leading-snug"><b>{p.letra}.</b> {p.texto} <b>{p.respuesta}</b></li>; })}
            </ul>
          </div>
        );
      })}
    </div>
  );
};

const Partida = ({ v, ordenar }: { v: VistaMando & { estado: Estado }; ordenar: Ordenar }) => {
  const e = v.estado;
  const sinJuzgar = v.enviando || (e.fase !== 'jugando' && e.fase !== 'pausa');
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
            <button disabled={v.enviando} onClick={() => ordenar({ tipo: 'turno' })} className={`${botonBase} py-8 text-2xl text-[#0a1030]`} style={{ backgroundColor: COLOR_JUGADOR[e.proximo] }}>
              Dar paso a {e.jugadores[e.proximo].nombre}
            </button>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button disabled={sinJuzgar} onClick={() => ordenar({ tipo: 'fallo' })} className={`${botonBase} bg-[#d3203a] py-8 text-2xl`}>Fallo</button>
                <button disabled={sinJuzgar} onClick={() => ordenar({ tipo: 'acierto' })} className={`${botonBase} bg-[#15924f] py-8 text-2xl`}>Acierto</button>
              </div>
              <button disabled={sinJuzgar} onClick={() => ordenar({ tipo: 'pasa' })} className={`${botonBase} bg-[#2a48c8] py-6 text-2xl`}>Pasapalabra</button>
            </>
          )}
        </>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button className={`${botonMenor} py-4`} disabled={v.enviando || (e.fase !== 'jugando' && e.fase !== 'pausa')} onClick={() => ordenar({ tipo: e.fase === 'pausa' ? 'reanudar' : 'pausa' })}>
          {e.fase === 'pausa' ? 'Reanudar' : 'Pausa'}
        </button>
        <button className={`${botonMenor} py-4`} disabled={v.enviando || !v.puedeDeshacer} onClick={() => ordenar({ tipo: 'deshacer' })}>Deshacer</button>
      </div>
    </div>
  );
};

const Conectado = ({ codigo }: { codigo: string }) => {
  const [control] = useState(() => new Controlador(codigo));
  const v = useSyncExternalStore(control.suscribir, control.leer);

  useEffect(() => {
    control.abrir();
    return () => control.cerrar();
  }, [control]);

  const ordenar: Ordenar = o => {
    navigator.vibrate?.(15);
    control.ordenar(o);
  };

  if (!v.estado) {
    return (
      <div className="py-24 text-center">
        <p className="text-xl font-bold">Buscando la pantalla…</p>
        <p className="mx-auto mt-3 max-w-sm text-[#c5ceff]">Deja abierta la página del rosco en el ordenador que proyecta. Si no aparece en unos segundos, vuelve a escanear su código.</p>
      </div>
    );
  }

  const aviso = !v.enLinea ? 'Sin conexión con la pantalla. Reintentando…' : v.noLlego ? 'La última orden no ha llegado. Púlsala otra vez.' : null;
  return (
    <div className="grid gap-4">
      {aviso && <p role="alert" className="rounded-xl bg-[#ffd166] px-4 py-3 font-bold text-[#0a1030]">{aviso}</p>}
      {v.estado.fase === 'previa'
        ? <Preparar e={v.estado} ordenar={ordenar} enviando={false} />
        : <Partida v={{ ...v, estado: v.estado }} ordenar={ordenar} />}
      <Ajustes e={v.estado} ordenar={ordenar} />
    </div>
  );
};

export default function Mando() {
  const [codigo, setCodigo] = useState(leerCodigo);
  useDespierta();

  // Al escanear otro código con el mando ya abierto solo cambia el final de la dirección
  useEffect(() => {
    const alCambiar = () => setCodigo(leerCodigo());
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);

  return (
    <div className="fixed inset-0 z-[100] touch-manipulation overflow-y-auto overscroll-contain bg-[#0a1030] text-white">
      <div className="mx-auto max-w-lg px-4 pb-10 pt-4">
        {codigo ? <Conectado key={codigo} codigo={codigo} /> : (
          <div className="py-24 text-center">
            <p className="text-xl font-bold">Falta el código</p>
            <p className="mx-auto mt-3 max-w-sm text-[#c5ceff]">Abre la página del rosco en el ordenador y escanea con este móvil el código que aparece.</p>
          </div>
        )}
      </div>
    </div>
  );
}
