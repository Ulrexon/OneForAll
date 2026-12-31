"use client";

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { Anfitrion, type VistaPantalla } from './comun/anfitrion';
import { ESTILOS_PANTALLA } from './comun/estilos';
import { Logo, MarcaDeAgua } from './comun/Marca';
import { JUEGOS, type Juego, faseDe } from './comun/global';
import { ordenDeTecla } from './comun/teclas';
import { useDespierta } from './comun/usarDespierta';
import FilaEmojis from './emojis/FilaEmojis';
import PantallaEmojis from './emojis/PantallaEmojis';
import PantallaFrente from './frente/PantallaFrente';
import PantallaRosco from './rosco/PantallaRosco';
import PantallaTestamento from './testamento/PantallaTestamento';

const boton = 'rounded-xl px-6 py-4 text-lg font-bold outline-none transition-colors focus-visible:ring-4 focus-visible:ring-white disabled:opacity-50';

const DIBUJO: Record<Juego, React.ReactNode> = {
  rosco: (
    <svg viewBox="0 0 200 200" className="max-h-full w-full">
      {Array.from('ABCDEFGHIJLM', (l, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return (
          <g key={l} transform={`translate(${Math.round(100 + 78 * Math.cos(a))} ${Math.round(100 + 78 * Math.sin(a))})`}>
            <circle r={18} fill={i < 3 ? '#3d9418' : i === 3 ? '#d3203a' : '#118085'} />
            <text y={7} textAnchor="middle" fontSize={20} fontWeight={800} fill="#fff">{l}</text>
          </g>
        );
      })}
      <circle cx={100} cy={100} r={46} fill="none" stroke="#ff9f1c" strokeWidth={6} />
      <text x={100} y={114} textAnchor="middle" fontSize={40} fontWeight={800} fill="#fff">?</text>
    </svg>
  ),
  frente: (
    <svg viewBox="0 0 200 200" className="max-h-full w-full">
      <path d="M40 200c0-34 26-50 60-50s60 16 60 50" fill="#45c4ff" />
      <circle cx={100} cy={96} r={58} fill="#ffd166" />
      <path d="M78 122q22 20 44 0" fill="none" stroke="#04303a" strokeWidth={7} strokeLinecap="round" />
      <circle cx={80} cy={100} r={7} fill="#04303a" /><circle cx={120} cy={100} r={7} fill="#04303a" />
      <g transform="rotate(-5 100 56)"><rect x={34} y={32} width={132} height={48} rx={10} fill="#fff" /><text x={100} y={67} textAnchor="middle" fontSize={32} fontWeight={800} fill="#04303a">JONÁS</text></g>
    </svg>
  ),
  emojis: <FilaEmojis emojis={['🐘', '🚢', '🌈']} alto={10} ancho={13.5} />,
  testamento: (
    <svg viewBox="0 0 200 200" className="max-h-full w-full">
      <path d="M100 52C78 36 46 34 14 42v116c32-8 64-6 86 10z" fill="#ff9f1c" />
      <path d="M100 52c22-16 54-18 86-10v116c-32-8-64-6-86 10z" fill="#45c4ff" />
      <text x={56} y={122} textAnchor="middle" fontSize={54} fontWeight={800} fill="#04303a">A</text>
      <text x={144} y={122} textAnchor="middle" fontSize={54} fontWeight={800} fill="#04303a">N</text>
    </svg>
  ),
};

const Menu = ({ elegir }: { elegir: (j: Juego) => void }) => (
  <div className="relative flex h-full flex-col items-center justify-center gap-[4vh] overflow-y-auto px-[4vw] py-[3vh]">
    <div className="flex w-full items-center justify-between gap-[3vw]">
      <h1 className="text-[min(11vh,6.4vw)] font-extrabold leading-none tracking-tight [font-stretch:118%]">¿A qué jugamos?</h1>
      <Logo className="h-[min(13vh,9vw)] w-auto shrink-0" />
    </div>
    <ul className="grid w-full gap-[2vw] md:grid-cols-2">
      {JUEGOS.map(j => (
        <li key={j.id}>
          <button onClick={() => elegir(j.id)} className="flex h-full min-h-[32vh] w-full items-center gap-[2vw] rounded-[3vh] bg-[#084a55] p-[3vh_2vw] text-left outline-none transition-colors hover:bg-[#0b5d67] focus-visible:ring-8 focus-visible:ring-[#ff9f1c]">
            <span className="grid h-[24vh] w-[14vw] shrink-0 place-items-center" aria-hidden="true">{DIBUJO[j.id]}</span>
            <span className="min-w-0">
              <span className="block text-balance text-[max(1.2rem,min(5.4vh,2.9vw))] font-extrabold leading-[1.06]">{j.nombre}</span>
              <span className="mt-[1.4vh] block text-balance text-[max(1rem,min(3.2vh,1.75vw))] leading-snug text-[#c6e9ec]">{j.texto}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  </div>
);

const Preparacion = ({ v, sala, cerrar }: { v: VistaPantalla; sala: Anfitrion; cerrar: () => void }) => {
  const enlace = `${window.location.origin}${usePathname().replace(/\/$/, '')}/mando#${v.codigo}`;
  // Con un mando ya conectado, o con un juego abierto, el código no se enseña solo: el público podría escanearlo
  const [pedido, setPedido] = useState(false);
  const verCodigo = pedido || (!v.mandoConectado && !v.estado.juego);
  const preparar = () => {
    sala.activarSonido();
    // Sin pantalla completa también se puede jugar, así que no se espera a que el navegador la conceda
    document.documentElement.requestFullscreen?.().catch(() => undefined);
    cerrar();
  };

  return (
    <div className="absolute inset-0 z-10 overflow-y-auto bg-[#04303a]">
      <div className="mx-auto grid min-h-full max-w-5xl items-center gap-10 px-6 py-10 md:grid-cols-[1fr_auto]">
        <div>
          <Logo className="mb-8 h-24 w-auto" />
          <h1 className="text-5xl font-extrabold leading-none tracking-tight [font-stretch:115%]">Juegos</h1>
          <p className="mt-2 text-lg font-bold text-[#84dbdc]">Iglesia Cristiana Evangélica Rutlla, Girona</p>
          <p className="mt-4 max-w-prose text-lg text-[#c6e9ec]">
            Esta es la pantalla que se proyecta. Conecta el mando antes de encender el proyector: quien escanee el código verá las respuestas.
          </p>
          <ol className="mt-8 grid list-decimal gap-3 pl-6 text-lg marker:font-bold marker:text-[#ff9f1c]">
            <li>Escanea el código con el móvil del presentador.</li>
            <li>Pulsa «Preparar pantalla» en este ordenador.</li>
            <li>Elige el juego desde el móvil. Sirve el mismo mando para todos.</li>
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={preparar} className={`${boton} bg-[#ff9f1c] text-[#04303a] hover:bg-[#ffb44d]`}>{v.estado.juego ? 'Volver al juego' : 'Preparar pantalla'}</button>
            <a href={enlace} target="_blank" rel="noreferrer" className={`${boton} bg-[#0b5d67] hover:bg-[#12808a]`}>Abrir el mando en este ordenador</a>
          </div>
          <details className="mt-6 text-[#c6e9ec]">
            <summary className="cursor-pointer rounded outline-none focus-visible:ring-2 focus-visible:ring-white">Jugar con el teclado, sin mando</summary>
            <ul className="mt-2 grid gap-1">
              <li><b>1, 2, 3, 4</b> elige el juego en el menú, <b>M</b> vuelve al menú y <b>Z</b> deshace.</li>
              <li><b>Espacio</b> empieza, da paso, pausa y sigue.</li>
              <li>Rosco: <b>A</b> acierto, <b>F</b> fallo, <b>P</b> pasapalabra.</li>
              <li>Frente: <b>A</b> acierto, <b>P</b> pasar tarjeta.</li>
              <li>Emojis: <b>1</b> o <b>2</b> da el punto a ese equipo, <b>0</b> a nadie, <b>P</b> pista.</li>
              <li>Testamentos: <b>A</b> responden Antiguo, <b>N</b> responden Nuevo.</li>
            </ul>
          </details>
        </div>
        <div className="w-[300px] justify-self-center text-center">
          {verCodigo ? (
            <div className="rounded-2xl bg-white p-5"><QRCodeSVG value={enlace} size={260} level="M" title="Código para abrir el mando" /></div>
          ) : (
            <button onClick={() => setPedido(true)} className={`${boton} aspect-square w-full bg-[#084a55] hover:bg-[#0b5d67]`}>Mostrar el código del mando</button>
          )}
          <p className="mt-4 text-lg font-bold" role="status">
            {v.mandoConectado ? '✓ Mando conectado' : v.red > 0 ? 'Esperando al mando…' : 'Conectando a internet…'}
          </p>
          <button onClick={() => sala.renovarCodigo()} className="mt-1 rounded-lg px-3 py-2 text-sm text-[#c6e9ec] underline underline-offset-4 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white">
            Cambiar el código y desconectar los mandos
          </button>
        </div>
      </div>
    </div>
  );
};

export default function Pantalla() {
  const [sala] = useState(() => new Anfitrion());
  const v = useSyncExternalStore(sala.suscribir, sala.leer);
  const [preparando, setPreparando] = useState(true);
  const e = v.estado;
  useDespierta();

  useEffect(() => {
    sala.abrir();
    return () => sala.cerrar();
  }, [sala]);

  useEffect(() => {
    const alPulsar = (ev: KeyboardEvent) => {
      if (preparando || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const orden = ordenDeTecla(sala.leer().estado, ev.key);
      if (!orden) return;
      ev.preventDefault();
      sala.ordenar(orden);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [sala, preparando]);

  if (v.desplazada) {
    return (
      <div className="fixed inset-0 z-[100] grid place-items-center bg-[#04303a] p-6 text-center text-white">
        <div>
          <p className="text-2xl font-bold">Los juegos se han abierto en otra pestaña</p>
          <button onClick={() => window.location.reload()} className={`${boton} mt-6 bg-[#ff9f1c] text-[#04303a]`}>Usar esta pestaña</button>
        </div>
      </div>
    );
  }

  const discreto = 'rounded-lg px-3 py-2 text-sm text-[#84dbdc] opacity-50 outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white';
  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#04303a] text-white">
      <style>{ESTILOS_PANTALLA}</style>
      <MarcaDeAgua />
      {e.juego === null && <Menu elegir={a => sala.ordenar({ juego: 'sala', orden: { tipo: 'ir', a } })} />}
      {e.juego === 'rosco' && <PantallaRosco e={e.rosco} />}
      {e.juego === 'frente' && <PantallaFrente e={e.frente} />}
      {e.juego === 'emojis' && <PantallaEmojis e={e.emojis} />}
      {e.juego === 'testamento' && <PantallaTestamento e={e.testamento} />}

      {e.juego && faseDe(e) === 'previa' && <Logo className="absolute bottom-[3vh] left-[2.5vw] h-[min(11vh,8vw)] w-auto" />}

      {!preparando && faseDe(e) !== 'jugando' && (
        <div className="absolute bottom-2 right-2 flex">
          {e.juego && <button onClick={() => sala.ordenar({ juego: 'sala', orden: { tipo: 'ir', a: null } })} className={discreto}>Menú</button>}
          <button onClick={() => setPreparando(true)} className={discreto}>Ajustes</button>
        </div>
      )}
      {preparando && <Preparacion v={v} sala={sala} cerrar={() => setPreparando(false)} />}
    </div>
  );
}
