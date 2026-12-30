"use client";

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import Rosco, { COLOR_JUGADOR } from './Rosco';
import { type Estado, type Indice, type Jugador, type Orden, preguntaDe, resultadoFinal } from './juego';
import { Partida, type VistaPantalla } from './partida';
import { useDespierta } from './usarDespierta';

const ESTILOS = `
html { overflow: hidden; }
@keyframes rosco-latido { 50% { transform: scale(1.1); } }
@keyframes rosco-palabra { from { opacity: 0; transform: translateY(-0.35em) scale(0.9); } }
@keyframes rosco-confeti { to { transform: translate3d(var(--dx), 112vh, 0) rotate(var(--giro)); } }
.rosco-actual { animation: rosco-latido 1.4s ease-in-out infinite; }
.rosco-palabra { animation: rosco-palabra 260ms cubic-bezier(0.2, 0.9, 0.3, 1.2); }
.rosco-confeti { position: absolute; top: -6vh; animation: rosco-confeti linear infinite; }
.rosco-columnas { transition: grid-template-columns 700ms cubic-bezier(0.6, 0, 0.2, 1); }
@media (prefers-reduced-motion: reduce) {
  .rosco-actual, .rosco-palabra { animation: none; }
  .rosco-confeti { display: none; }
  .rosco-columnas { transition: none; }
}`;

const TECLAS: Record<string, Orden['tipo']> = { a: 'acierto', f: 'fallo', p: 'pasa', z: 'deshacer' };

const boton = 'rounded-xl px-6 py-4 text-lg font-bold outline-none transition-colors focus-visible:ring-4 focus-visible:ring-white disabled:opacity-50';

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
      className={`rosco-palabra rounded-full px-[1em] py-[0.18em] font-extrabold leading-tight ${estilo}`}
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
        <p className="text-[7vh] font-extrabold leading-tight" style={{ color: ganador === null ? '#fff' : COLOR_JUGADOR[ganador] }}>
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
        <span style={{ color: COLOR_JUGADOR[e.proximo] }}>{e.jugadores[e.proximo].nombre}</span>
      </p>
    );
  }
  if (e.fase === 'pausa') return <p className="text-[5vh] font-bold text-[#c5ceff]">En pausa</p>;

  const p = preguntaDe(j);
  return (
    <div className="flex max-w-[92vw] items-center gap-[2.5vw]">
      <p className="shrink-0 text-center font-extrabold leading-none" style={{ color: COLOR_JUGADOR[e.turno] }}>
        <span className="block text-[2.8vh]">{p.tipo === 'empieza' ? 'Empieza por' : 'Contiene la'}</span>
        <span className="block text-[9vh]">{p.letra}</span>
      </p>
      {e.mostrarPregunta && <p className="text-balance text-[min(5.3vh,2.9vw)] font-semibold leading-[1.18]">{p.texto}</p>}
    </div>
  );
};

const Confeti = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    {Array.from({ length: 70 }, (_, i) => (
      <span
        key={i}
        className="rosco-confeti"
        style={{
          left: `${(i * 37) % 100}%`,
          width: 8 + (i % 4) * 3,
          height: 14 + (i % 3) * 5,
          background: ['#ff9f1c', '#45c4ff', '#ffd166', '#ffffff', '#15924f'][i % 5],
          animationDuration: `${4 + (i % 7) * 0.6}s`,
          animationDelay: `-${(i * 0.53) % 7}s`,
          ['--dx' as string]: `${((i * 13) % 20) - 10}vw`,
          ['--giro' as string]: `${360 + (i % 5) * 180}deg`,
        }}
      />
    ))}
  </div>
);

const Preparacion = ({ v, partida, cerrar }: { v: VistaPantalla; partida: Partida; cerrar: () => void }) => {
  const enlace = `${window.location.origin}${usePathname().replace(/\/$/, '')}/mando#${v.codigo}`;
  // Con un mando ya conectado, o con la partida empezada, el código no se enseña solo: el público podría escanearlo
  const [pedido, setPedido] = useState(false);
  const verCodigo = pedido || (!v.mandoConectado && v.estado.fase === 'previa');
  const preparar = () => {
    partida.activarSonido();
    // Sin pantalla completa también se puede jugar, así que no se espera a que el navegador la conceda
    document.documentElement.requestFullscreen?.().catch(() => undefined);
    cerrar();
  };

  return (
    <div className="absolute inset-0 z-10 overflow-y-auto bg-[#0a1030]">
      <div className="mx-auto grid min-h-full max-w-5xl items-center gap-10 px-6 py-10 md:grid-cols-[1fr_auto]">
        <div>
          <h1 className="text-5xl font-extrabold leading-none tracking-tight [font-stretch:115%]">El Rosco Bíblico</h1>
          <p className="mt-4 max-w-prose text-lg text-[#c5ceff]">
            Esta es la pantalla que se proyecta. Conecta el mando antes de encender el proyector: quien escanee el código verá las respuestas.
          </p>
          <ol className="mt-8 grid list-decimal gap-3 pl-6 text-lg marker:font-bold marker:text-[#ff9f1c]">
            <li>Escanea el código con el móvil del presentador.</li>
            <li>En el móvil, escribe los nombres y elige el tiempo.</li>
            <li>Pulsa «Preparar pantalla» en este ordenador.</li>
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={preparar} className={`${boton} bg-[#ff9f1c] text-[#0a1030] hover:bg-[#ffb44d]`}>{v.estado.fase === 'previa' ? 'Preparar pantalla' : 'Volver a la partida'}</button>
            <a href={enlace} target="_blank" rel="noreferrer" className={`${boton} bg-[#1d2a72] hover:bg-[#283894]`}>Abrir el mando en este ordenador</a>
          </div>
          <p className="mt-6 text-[#c5ceff]">
            Sin mando también se puede jugar con el teclado: <b>espacio</b> inicia el turno y pausa, <b>A</b> acierto, <b>F</b> fallo, <b>P</b> pasapalabra, <b>Z</b> deshacer.
          </p>
        </div>
        <div className="w-[300px] justify-self-center text-center">
          {verCodigo ? (
            <div className="rounded-2xl bg-white p-5"><QRCodeSVG value={enlace} size={260} level="M" title="Código para abrir el mando" /></div>
          ) : (
            <button onClick={() => setPedido(true)} className={`${boton} aspect-square w-full bg-[#16205a] hover:bg-[#1d2a72]`}>Mostrar el código del mando</button>
          )}
          <p className="mt-4 text-lg font-bold" role="status">
            {v.mandoConectado ? '✓ Mando conectado' : v.red > 0 ? 'Esperando al mando…' : 'Conectando a internet…'}
          </p>
          <button onClick={() => partida.renovarCodigo()} className="mt-1 rounded-lg px-3 py-2 text-sm text-[#c5ceff] underline underline-offset-4 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white">
            Cambiar el código y desconectar los mandos
          </button>
        </div>
      </div>
    </div>
  );
};

export default function Pantalla() {
  const [partida] = useState(() => new Partida());
  const v = useSyncExternalStore(partida.suscribir, partida.leer);
  const [preparando, setPreparando] = useState(true);
  const e = v.estado;
  useDespierta();

  useEffect(() => {
    partida.abrir();
    return () => partida.cerrar();
  }, [partida]);

  useEffect(() => {
    const alPulsar = (ev: KeyboardEvent) => {
      if (preparando || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const { fase, jugadores, duracion } = partida.leer().estado;
      let tipo: Orden['tipo'] | undefined = TECLAS[ev.key.toLowerCase()];
      if (ev.key === ' ') {
        if (fase === 'previa') {
          partida.ordenar({ tipo: 'empezar', config: { nombres: [jugadores[0].nombre, jugadores[1].nombre], duracion, primero: partida.leer().estado.turno, intercambiados: jugadores[0].rosco === 1 } });
        } else {
          tipo = fase === 'espera' ? 'turno' : fase === 'jugando' ? 'pausa' : fase === 'pausa' ? 'reanudar' : undefined;
        }
        ev.preventDefault();
      }
      if (tipo) partida.ordenar({ tipo } as Orden);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [partida, preparando]);

  if (v.desplazada) {
    return (
      <div className="fixed inset-0 z-[100] grid place-items-center bg-[#0a1030] p-6 text-center text-white">
        <div>
          <p className="text-2xl font-bold">El rosco se ha abierto en otra pestaña</p>
          <button onClick={() => window.location.reload()} className={`${boton} mt-6 bg-[#ff9f1c] text-[#0a1030]`}>Usar esta pestaña</button>
        </div>
      </div>
    );
  }

  const iguales = e.fase === 'previa' || e.fase === 'fin';
  const columnas = iguales ? '1fr 1fr' : e.turno === 0 ? '2.1fr 1fr' : '1fr 2.1fr';

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#0a1030] text-white">
      <style>{ESTILOS}</style>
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
                    color={COLOR_JUGADOR[i]}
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

      {!preparando && e.fase !== 'jugando' && (
        <button onClick={() => setPreparando(true)} className="absolute bottom-3 right-3 rounded-lg px-3 py-2 text-sm text-[#8ea2ff] opacity-50 outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white">
          Ajustes
        </button>
      )}
      {preparando && <Preparacion v={v} partida={partida} cerrar={() => setPreparando(false)} />}
    </div>
  );
}
