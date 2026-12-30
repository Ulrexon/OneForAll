import { barajar, sacar } from '../comun/mazo';
import { TARJETAS } from './tarjetas';

export type Indice = 0 | 1;
export type Equipo = { nombre: string; puntos: [number, number, number] };

// espera: entre turnos, con el reloj parado y sin tarjeta en la pantalla
export type Fase = 'previa' | 'espera' | 'jugando' | 'pausa' | 'fin';

export type Estado = {
  fase: Fase;
  equipos: [Equipo, Equipo];
  turno: Indice;
  rondas: 1 | 2 | 3; // cuántas se juegan
  ronda: 0 | 1 | 2;
  duracion: number; // segundos por turno
  cuantas: number;
  tiempo: number; // milisegundos que le quedan al turno
  mazo: number[]; // las tarjetas de la partida, las mismas en las tres rondas
  monton: number[]; // las que faltan en esta ronda; la primera es la que se juega
  acertadas: number[]; // las del turno en curso o, en la espera, las del que acaba de terminar
  cierre: { equipo: Indice; motivo: 'tiempo' | 'ronda' } | null;
  usadas: number[];
};

export type Configuracion = { nombres: [string, string]; duracion: number; cuantas: number; rondas: 1 | 2 | 3; primero: Indice };

export type Orden =
  | { tipo: 'configurar' | 'empezar'; config: Configuracion }
  | { tipo: 'turno' | 'acierto' | 'pasa' | 'pausa' | 'reanudar' | 'terminar' | 'reiniciar' }
  | { tipo: 'ajustarTiempo'; segundos: number };

const RONDAS = [
  { nombre: 'Descríbelo', regla: 'Hablad todo lo que queráis, sin decir lo que pone en la tarjeta.' },
  { nombre: 'Una sola palabra', regla: 'Su equipo solo puede decir una palabra por tarjeta.' },
  { nombre: 'Solo mímica', regla: 'Ni palabras ni sonidos: solo gestos.' },
] as const;

// Con dos rondas se salta la de una sola palabra, que es la más difícil
export const rondasDe = (cuantas: 1 | 2 | 3) => (cuantas === 3 ? [...RONDAS] : cuantas === 2 ? [RONDAS[0], RONDAS[2]] : [RONDAS[0]]);
export const rondaDe = (e: Estado) => rondasDe(e.rondas)[e.ronda];

const equipoNuevo = (nombre: string): Equipo => ({ nombre, puntos: [0, 0, 0] });

export const estadoInicial = (): Estado => ({
  fase: 'previa',
  equipos: [equipoNuevo('Equipo 1'), equipoNuevo('Equipo 2')],
  turno: 0,
  rondas: 2,
  ronda: 0,
  duracion: 60,
  cuantas: 15,
  tiempo: 60000,
  mazo: [],
  monton: [],
  acertadas: [],
  cierre: null,
  usadas: [],
});

export const total = (q: Equipo) => q.puntos[0] + q.puntos[1] + q.puntos[2];

const deTema = (tema: 'biblia' | 'iglesia') => TARJETAS.map((_, i) => i).filter(i => TARJETAS[i].tema === tema);

// Siete de cada diez son bíblicas y el resto, de la iglesia y de Nochevieja
const mazoNuevo = (cuantas: number, usadas: number[]) => {
  const biblicas = Math.round(cuantas * 0.7);
  return [...sacar(deTema('biblia'), usadas, biblicas), ...sacar(deTema('iglesia'), usadas, cuantas - biblicas)];
};

const aplicarConfig = (e: Estado, c: Configuracion): Estado => ({
  ...e,
  equipos: [equipoNuevo(c.nombres[0].trim() || 'Equipo 1'), equipoNuevo(c.nombres[1].trim() || 'Equipo 2')],
  turno: c.primero,
  duracion: c.duracion,
  cuantas: c.cuantas,
  rondas: c.rondas,
  tiempo: c.duracion * 1000,
});

const otro = (i: Indice): Indice => (i === 0 ? 1 : 0);

// Devuelve el mismo objeto si la orden no tiene sentido en este momento
export const aplicar = (e: Estado, o: Orden): Estado => {
  const enTurno = e.fase === 'jugando' || e.fase === 'pausa';
  switch (o.tipo) {
    case 'configurar':
      return e.fase === 'previa' ? aplicarConfig(e, o.config) : e;
    case 'empezar': {
      if (e.fase !== 'previa') return e;
      const mazo = mazoNuevo(o.config.cuantas, e.usadas);
      return {
        ...aplicarConfig(e, o.config),
        fase: 'espera',
        ronda: 0,
        mazo,
        monton: barajar(mazo),
        acertadas: [],
        cierre: null,
        usadas: [...e.usadas.filter(i => !mazo.includes(i)), ...mazo],
      };
    }
    case 'turno':
      return e.fase === 'espera' ? { ...e, fase: 'jugando', tiempo: e.duracion * 1000, acertadas: [], cierre: null } : e;
    case 'acierto': {
      if (!enTurno) return e;
      const [carta, ...monton] = e.monton;
      const puntos = [...e.equipos[e.turno].puntos] as Equipo['puntos'];
      puntos[e.ronda]++;
      const equipo = { ...e.equipos[e.turno], puntos };
      const s: Estado = {
        ...e,
        equipos: e.turno === 0 ? [equipo, e.equipos[1]] : [e.equipos[0], equipo],
        monton,
        acertadas: [...e.acertadas, carta],
      };
      if (monton.length) return s;
      const cierre = { equipo: e.turno, motivo: 'ronda' as const };
      if (e.ronda + 1 === e.rondas) return { ...s, fase: 'fin', cierre };
      return { ...s, fase: 'espera', ronda: (e.ronda + 1) as 1 | 2, turno: otro(e.turno), monton: barajar(e.mazo), cierre };
    }
    case 'pasa':
      return enTurno && e.monton.length > 1 ? { ...e, monton: [...e.monton.slice(1), e.monton[0]] } : e;
    case 'pausa':
      return e.fase === 'jugando' ? { ...e, fase: 'pausa' } : e;
    case 'reanudar':
      return e.fase === 'pausa' ? { ...e, fase: 'jugando' } : e;
    case 'ajustarTiempo':
      return enTurno ? { ...e, tiempo: Math.max(1000, e.tiempo + o.segundos * 1000) } : e;
    case 'terminar':
      return e.fase === 'previa' || e.fase === 'fin' ? e : { ...e, fase: 'fin' };
    case 'reiniciar':
      return {
        ...estadoInicial(),
        equipos: [equipoNuevo(e.equipos[0].nombre), equipoNuevo(e.equipos[1].nombre)],
        duracion: e.duracion,
        cuantas: e.cuantas,
        rondas: e.rondas,
        tiempo: e.duracion * 1000,
        usadas: e.usadas,
      };
  }
};

export const avanzarReloj = (e: Estado, ms: number): Estado => {
  if (e.fase !== 'jugando') return e;
  const tiempo = Math.max(0, e.tiempo - ms);
  if (tiempo > 0) return { ...e, tiempo };
  // Se vuelve a barajar porque toda la sala ha visto la tarjeta que se quedó a medias
  return { ...e, tiempo: 0, fase: 'espera', turno: otro(e.turno), monton: barajar(e.monton), cierre: { equipo: e.turno, motivo: 'tiempo' } };
};

export const ganador = (e: Estado): Indice | null => {
  const dif = total(e.equipos[0]) - total(e.equipos[1]);
  return dif === 0 ? null : dif > 0 ? 0 : 1;
};
