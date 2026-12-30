import { sacar } from '../comun/mazo';
import { type Testamento, VERSICULOS } from './versiculos';

export type Indice = 0 | 1;

// espera: antes del primer versículo. resuelta: se ve la solución hasta que el presentador pasa al siguiente
export type Fase = 'previa' | 'espera' | 'jugando' | 'pausa' | 'resuelta' | 'fin';

export type Estado = {
  fase: Fase;
  nombres: [string, string];
  primero: Indice;
  duracion: number; // segundos por versículo; 0 es sin límite
  cuantos: number; // siempre par, para que respondan los mismos
  lista: number[];
  pos: number;
  tiempo: number;
  respuestas: (Testamento | null)[]; // null si se acabó el tiempo
  usados: number[];
};

export type Configuracion = { nombres: [string, string]; primero: Indice; duracion: number; cuantos: number };

export type Orden =
  | { tipo: 'configurar' | 'empezar'; config: Configuracion }
  | { tipo: 'siguiente' | 'pausa' | 'reanudar' | 'terminar' | 'reiniciar' }
  | { tipo: 'responde'; valor: Testamento }
  | { tipo: 'ajustarTiempo'; segundos: number };

export const NOMBRE: Record<Testamento, string> = { antiguo: 'Antiguo Testamento', nuevo: 'Nuevo Testamento' };

export const estadoInicial = (): Estado => ({
  fase: 'previa',
  nombres: ['Equipo 1', 'Equipo 2'],
  primero: 0,
  duracion: 20,
  cuantos: 16,
  lista: [],
  pos: 0,
  tiempo: 20000,
  respuestas: [],
  usados: [],
});

export const versiculoDe = (e: Estado, pos = e.pos) => VERSICULOS[e.lista[pos]];

// Responden una vez cada uno
export const turnoDe = (e: Estado, pos = e.pos): Indice => ((e.primero + pos) % 2 === 0 ? 0 : 1);

export const acertada = (e: Estado, pos = e.pos) => e.respuestas[pos] === versiculoDe(e, pos)?.de;

export const puntos = (e: Estado, i: Indice) => e.respuestas.filter((_, pos) => turnoDe(e, pos) === i && acertada(e, pos)).length;

const indices = (nivel: 1 | 2 | 3) => VERSICULOS.map((_, i) => i).filter(i => VERSICULOS[i].nivel === nivel);

// De menos a más difícil y con un número par de cada nivel: a los dos equipos les toca lo mismo
const listaNueva = (cuantos: number, usados: number[]) => {
  const faciles = Math.round(cuantos * 0.2) * 2;
  const dificiles = cuantos - faciles * 2;
  return [
    ...sacar(indices(1), usados, faciles),
    ...sacar(indices(2), usados, faciles),
    ...sacar(indices(3), usados, dificiles),
  ];
};

const aplicarConfig = (e: Estado, c: Configuracion): Estado => ({
  ...e,
  nombres: [c.nombres[0].trim() || 'Equipo 1', c.nombres[1].trim() || 'Equipo 2'],
  primero: c.primero,
  duracion: c.duracion,
  cuantos: c.cuantos,
  tiempo: c.duracion * 1000,
});

const resolver = (e: Estado, valor: Testamento | null): Estado => ({ ...e, fase: 'resuelta', respuestas: [...e.respuestas.slice(0, e.pos), valor] });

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
        respuestas: [],
        usados: [...e.usados.filter(i => !lista.includes(i)), ...lista],
      };
    }
    case 'siguiente': {
      if (e.fase !== 'espera' && e.fase !== 'resuelta') return e;
      const pos = e.fase === 'espera' ? 0 : e.pos + 1;
      if (pos >= e.lista.length) return { ...e, fase: 'fin' };
      return { ...e, fase: 'jugando', pos, tiempo: e.duracion * 1000 };
    }
    case 'responde':
      return abierto ? resolver(e, o.valor) : e;
    case 'pausa':
      return e.fase === 'jugando' ? { ...e, fase: 'pausa' } : e;
    case 'reanudar':
      return e.fase === 'pausa' ? { ...e, fase: 'jugando' } : e;
    case 'ajustarTiempo':
      return abierto && e.duracion ? { ...e, tiempo: Math.max(1000, e.tiempo + o.segundos * 1000) } : e;
    case 'terminar':
      return e.fase === 'previa' || e.fase === 'fin' ? e : { ...e, fase: 'fin' };
    case 'reiniciar':
      return { ...estadoInicial(), nombres: e.nombres, primero: e.primero, duracion: e.duracion, cuantos: e.cuantos, tiempo: e.duracion * 1000, usados: e.usados };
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
