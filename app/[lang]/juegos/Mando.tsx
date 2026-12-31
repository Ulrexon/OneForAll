"use client";

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Controlador } from './comun/controlador';
import { Desplegable, botonMenor, foco } from './comun/estilos';
import { Logo } from './comun/Marca';
import { type Estado, JUEGOS, type Orden, type OrdenDeSala } from './comun/global';
import { codigoValido } from './comun/sala';
import { useDespierta } from './comun/usarDespierta';
import MandoEmojis from './emojis/MandoEmojis';
import MandoFrente from './frente/MandoFrente';
import MandoRosco from './rosco/MandoRosco';
import MandoTestamento from './testamento/MandoTestamento';

const CLAVE = 'juegos-mando';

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

const Volumen = ({ nombre, canal, valor, ordenar }: { nombre: string; canal: 'musica' | 'efectos'; valor: number; ordenar: (o: OrdenDeSala) => void }) => {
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

const Menu = ({ e, ordenar }: { e: Estado; ordenar: (o: OrdenDeSala) => void }) => (
  <div className="grid gap-3">
    <Logo className="h-16 w-auto justify-self-start" />
    <h1 className="py-2 text-3xl font-extrabold">¿A qué jugamos?</h1>
    {JUEGOS.map(j => {
      const { fase } = e[j.id];
      return (
        <button key={j.id} onClick={() => ordenar({ tipo: 'ir', a: j.id })} className={`rounded-2xl bg-[#0b5d67] p-5 text-left transition-colors active:bg-[#12808a] ${foco}`}>
          <span className="block text-2xl font-extrabold leading-tight">{j.nombre}</span>
          <span className="mt-1 block leading-snug text-[#c6e9ec]">{j.texto}</span>
          {fase !== 'previa' && <span className="mt-2 block font-bold text-[#ffd166]">{fase === 'fin' ? 'Partida terminada' : 'Partida a medias: sigue donde estaba'}</span>}
        </button>
      );
    })}
  </div>
);

const Conectado = ({ codigo }: { codigo: string }) => {
  const [control] = useState(() => new Controlador(codigo));
  const v = useSyncExternalStore(control.suscribir, control.leer);
  const e = v.estado;

  useEffect(() => {
    control.abrir();
    return () => control.cerrar();
  }, [control]);

  if (!e) {
    return (
      <div className="py-24 text-center">
        <p className="text-xl font-bold">Buscando la pantalla…</p>
        <p className="mx-auto mt-3 max-w-sm text-[#c6e9ec]">Deja abierta la página de los juegos en el ordenador que proyecta. Si no aparece en unos segundos, vuelve a escanear su código.</p>
      </div>
    );
  }

  const enviar = (o: Orden) => {
    navigator.vibrate?.(15);
    control.ordenar(o);
  };
  const deSala = (orden: OrdenDeSala) => enviar({ juego: 'sala', orden });
  const comunes = { deshacer: () => deSala({ tipo: 'deshacer' }), enviando: v.enviando, puedeDeshacer: v.puedeDeshacer };
  const aviso = !v.enLinea ? 'Sin conexión con la pantalla. Reintentando…' : v.noLlego ? 'La última orden no ha llegado. Púlsala otra vez.' : null;

  return (
    <div className="grid gap-4">
      {e.juego && (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate font-bold text-[#c6e9ec]">{JUEGOS.find(j => j.id === e.juego)?.nombre}</p>
          <button className={`${botonMenor} shrink-0 !py-2`} onClick={() => deSala({ tipo: 'ir', a: null })}>Cambiar de juego</button>
        </div>
      )}
      {aviso && <p role="alert" className="rounded-xl bg-[#ffd166] px-4 py-3 font-bold text-[#04303a]">{aviso}</p>}

      {e.juego === null && <Menu e={e} ordenar={deSala} />}
      {e.juego === 'rosco' && <MandoRosco e={e.rosco} ordenar={orden => enviar({ juego: 'rosco', orden })} {...comunes} />}
      {e.juego === 'frente' && <MandoFrente e={e.frente} ordenar={orden => enviar({ juego: 'frente', orden })} {...comunes} />}
      {e.juego === 'emojis' && <MandoEmojis e={e.emojis} ordenar={orden => enviar({ juego: 'emojis', orden })} {...comunes} />}
      {e.juego === 'testamento' && <MandoTestamento e={e.testamento} ordenar={orden => enviar({ juego: 'testamento', orden })} {...comunes} />}

      <Desplegable titulo="Volumen">
        <Volumen nombre="Música" canal="musica" valor={e.volMusica} ordenar={deSala} />
        <Volumen nombre="Efectos" canal="efectos" valor={e.volEfectos} ordenar={deSala} />
      </Desplegable>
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
    <div className="fixed inset-0 z-[100] touch-manipulation overflow-y-auto overscroll-contain bg-[#04303a] text-white">
      {/* Un nombre largo sin espacios no puede ensanchar el mando */}
      <div className="mx-auto max-w-lg px-4 pb-10 pt-4 [overflow-wrap:anywhere] [&_.grid>*]:min-w-0">
        {codigo ? <Conectado key={codigo} codigo={codigo} /> : (
          <div className="py-24 text-center">
            <p className="text-xl font-bold">Falta el código</p>
            <p className="mx-auto mt-3 max-w-sm text-[#c6e9ec]">Abre la página de los juegos en el ordenador y escanea con este móvil el código que aparece.</p>
          </div>
        )}
      </div>
    </div>
  );
}
