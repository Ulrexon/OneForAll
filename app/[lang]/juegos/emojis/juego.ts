import { sacar } from '../comun/mazo';
import { ACERTIJOS } from './acertijos';

export type Indice = 0 | 1;

// espera: antes del primer acertijo. resuelta: se ve la respuesta hasta que el presentador pasa al siguiente
export type Fase = 'previa' | 'espera' | 'jugando' | 'pausa' | 'resuelta' | 'fin';

export type Estado = {
  fase: Fase;
  nombres: [string, string];
  duracion: number; // segundos por acertijo; 0 es sin límite
  cuantos: number;
  lista: number[];
  pos: number;
  tiempo: number;
  pista: boolean;
  ganadores: (Indice | null)[]; // uno por acertijo resuelto; null si no lo acertó nadie
  usados: number[];
};

export type Configuracion = { nombres: [string, string]; duracion: number; cuantos: number };

export type Orden =
  | { tipo: 'configurar' | 'empezar'; config: Configuracion }
  | { tipo: 'siguiente' | 'pista' | 'pausa' | 'reanudar' | 'terminar' | 'reiniciar' }
  | { tipo: 'punto'; equipo: Indice | null }
  | { tipo: 'ajustarTiempo'; segundos: number };

export const estadoInicial = (): Estado => ({
  fase: 'previa',
  nombres: ['Equipo 1', 'Equipo 2'],
  duracion: 30,
  cuantos: 15,
  lista: [],
  pos: 0,
  tiempo: 30000,
  pista: false,
  ganadores: [],
  usados: [],
});

export const puntos = (e: Estado, i: Indice) => e.ganadores.filter(g => g === i).length;
export const acertijoDe = (e: Estado) => ACERTIJOS[e.lista[e.pos]];

const indices = (nivel: 1 | 2 | 3) => ACERTIJOS.map((_, i) => i).filter(i => ACERTIJOS[i].nivel === nivel);

// De menos a más difícil, con un reparto parecido entre los tres niveles
const listaNueva = (cuantos: number, usados: number[]) => {
  const faciles = Math.round(cuantos * 0.4);
  const dificiles = Math.round(cuantos * 0.2);
  return [
    ...sacar(indices(1), usados, faciles),
    ...sacar(indices(2), usados, cuantos - faciles - dificiles),
    ...sacar(indices(3), usados, dificiles),
  ];
};

const aplicarConfig = (e: Estado, c: Configuracion): Estado => ({
  ...e,
  nombres: [c.nombres[0].trim() || 'Equipo 1', c.nombres[1].trim() || 'Equipo 2'],
  duracion: c.duracion,
  cuantos: c.cuantos,
  tiempo: c.duracion * 1000,
});

const resolver = (e: Estado, quien: Indice | null): Estado => ({ ...e, fase: 'resuelta', ganadores: [...e.ganadores.slice(0, e.pos), quien] });

// Devuelve el mismo objeto si la orden no tiene sentido en este momento
export const aplicar = (e: Estado, o: Orden): Estado => {
  const abierto = e.fase === 'jugando' || e.fase === 'pausa';
  switch (o.tipo) {
    case 'configurar':
      return e.fase === 'previa' ? aplicarConfig(e, o.config) : e;
    case 'empezar': {
      if (e.fase !== 'previa') return e;
      const lista = listaNueva(o.config.cuantos, e.usados);
      return {
        ...aplicarConfig(e, o.config),
        fase: 'espera',
        lista,
        pos: 0,
        pista: false,
        ganadores: [],
        usados: [...e.usados.filter(i => !lista.includes(i)), ...lista],
      };
    }
    case 'siguiente': {
      if (e.fase !== 'espera' && e.fase !== 'resuelta') return e;
      const pos = e.fase === 'espera' ? 0 : e.pos + 1;
      if (pos >= e.lista.length) return { ...e, fase: 'fin' };
      return { ...e, fase: 'jugando', pos, pista: false, tiempo: e.duracion * 1000 };
    }
    case 'punto':
      // También con la respuesta ya a la vista, para corregir a quién se le da el punto
      return abierto || (e.fase === 'resuelta' && e.ganadores[e.pos] !== o.equipo) ? resolver(e, o.equipo) : e;
    case 'pista':
      return abierto && !e.pista ? { ...e, pista: true } : e;
    case 'pausa':
      return e.fase === 'jugando' ? { ...e, fase: 'pausa' } : e;
    case 'reanudar':
      return e.fase === 'pausa' ? { ...e, fase: 'jugando' } : e;
    case 'ajustarTiempo':
      return abierto && e.duracion ? { ...e, tiempo: Math.max(1000, e.tiempo + o.segundos * 1000) } : e;
    case 'terminar':
      return e.fase === 'previa' || e.fase === 'fin' ? e : { ...e, fase: 'fin' };
    case 'reiniciar':
      return { ...estadoInicial(), nombres: e.nombres, duracion: e.duracion, cuantos: e.cuantos, tiempo: e.duracion * 1000, usados: e.usados };
  }
};

export const avanzarReloj = (e: Estado, ms: number): Estado => {
  if (e.fase !== 'jugando' || !e.duracion) return e;
  const tiempo = Math.max(0, e.tiempo - ms);
  return tiempo > 0 ? { ...e, tiempo } : resolver({ ...e, tiempo: 0 }, null);
};

export const ganador = (e: Estado): Indice | null => {
  const dif = puntos(e, 0) - puntos(e, 1);
  return dif === 0 ? null : dif > 0 ? 0 : 1;
};
