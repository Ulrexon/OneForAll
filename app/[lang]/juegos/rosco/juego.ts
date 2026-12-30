import { LETRAS, PREGUNTAS } from './preguntas';

export type EstadoLetra = 'pendiente' | 'acierto' | 'fallo' | 'pasada';
export type Resultado = 'acierto' | 'fallo' | 'pasa' | 'tiempo';
export type Indice = 0 | 1;

export type Jugador = {
  nombre: string;
  rosco: Indice;
  tiempo: number; // milisegundos que le quedan
  letras: EstadoLetra[];
  actual: number;
  ultima: { letra: number; resultado: Resultado } | null;
};

// espera: reloj parado hasta que el presentador da paso al turno de `proximo`
export type Fase = 'previa' | 'espera' | 'jugando' | 'pausa' | 'fin';

export type Estado = {
  seq: number;
  fase: Fase;
  turno: Indice;
  proximo: Indice;
  duracion: number; // segundos
  jugadores: [Jugador, Jugador];
  mostrarPregunta: boolean;
  volMusica: number;
  volEfectos: number;
};

export type Configuracion = { nombres: [string, string]; duracion: number; primero: Indice; intercambiados: boolean };

export type Orden =
  | { tipo: 'configurar'; config: Configuracion }
  | { tipo: 'empezar'; config: Configuracion }
  | { tipo: 'turno' | 'acierto' | 'fallo' | 'pasa' | 'pausa' | 'reanudar' | 'terminar' | 'reiniciar' | 'deshacer' }
  | { tipo: 'ajustarTiempo'; jugador: Indice; segundos: number }
  | { tipo: 'mostrarPregunta'; valor: boolean }
  | { tipo: 'volumen'; canal: 'musica' | 'efectos'; valor: number };

const TOTAL = LETRAS.length;

const jugadorNuevo = (nombre: string, rosco: Indice, duracion: number): Jugador => ({
  nombre,
  rosco,
  tiempo: duracion * 1000,
  letras: Array<EstadoLetra>(TOTAL).fill('pendiente'),
  actual: 0,
  ultima: null,
});

export const estadoInicial = (): Estado => ({
  seq: 0,
  fase: 'previa',
  turno: 0,
  proximo: 0,
  duracion: 240,
  jugadores: [jugadorNuevo('Participante 1', 0, 240), jugadorNuevo('Participante 2', 1, 240)],
  mostrarPregunta: true,
  volMusica: 0.6,
  volEfectos: 0.9,
});

export const preguntaDe = (j: Jugador, letra = j.actual) => {
  const par = PREGUNTAS[letra];
  return { letra: par.letra, tipo: par.tipo, ...par.roscos[j.rosco] };
};

export const contar = (j: Jugador, que: EstadoLetra) => j.letras.filter(l => l === que).length;

export const quedanLetras = (j: Jugador) => j.letras.some(l => l === 'pendiente' || l === 'pasada');

export const sigueEnJuego = (j: Jugador) => j.tiempo > 0 && quedanLetras(j);

const siguienteLetra = (letras: EstadoLetra[], desde: number) => {
  for (let i = 1; i <= TOTAL; i++) {
    const k = (desde + i) % TOTAL;
    if (letras[k] === 'pendiente' || letras[k] === 'pasada') return k;
  }
  return desde;
};

const conJugador = (e: Estado, i: Indice, j: Jugador): [Jugador, Jugador] =>
  i === 0 ? [j, e.jugadores[1]] : [e.jugadores[0], j];

// El turno del jugador actual ha acabado: decide quién sigue o si termina la partida
const cerrarTurno = (e: Estado): Estado => {
  const otro: Indice = e.turno === 0 ? 1 : 0;
  if (sigueEnJuego(e.jugadores[otro])) return { ...e, fase: 'espera', proximo: otro };
  if (sigueEnJuego(e.jugadores[e.turno])) return { ...e, fase: 'espera', proximo: e.turno };
  return { ...e, fase: 'fin' };
};

const aplicarConfig = (e: Estado, c: Configuracion): Estado => ({
  ...e,
  turno: c.primero,
  proximo: c.primero,
  duracion: c.duracion,
  jugadores: [
    jugadorNuevo(c.nombres[0].trim() || 'Participante 1', c.intercambiados ? 1 : 0, c.duracion),
    jugadorNuevo(c.nombres[1].trim() || 'Participante 2', c.intercambiados ? 0 : 1, c.duracion),
  ],
});

// Devuelve el mismo objeto si la orden no tiene sentido en este momento
export const aplicar = (e: Estado, o: Orden): Estado => {
  const nuevo = reducir(e, o);
  return nuevo === e ? e : { ...nuevo, seq: e.seq + 1 };
};

const reducir = (e: Estado, o: Orden): Estado => {
  const j = e.jugadores[e.turno];
  switch (o.tipo) {
    case 'configurar':
      return e.fase === 'previa' ? aplicarConfig(e, o.config) : e;
    case 'empezar':
      return e.fase === 'previa' ? { ...aplicarConfig(e, o.config), fase: 'espera' } : e;
    case 'turno': {
      if (e.fase !== 'espera') return e;
      const p = e.proximo;
      return { ...e, fase: 'jugando', turno: p, jugadores: conJugador(e, p, { ...e.jugadores[p], ultima: null }) };
    }
    case 'acierto':
    case 'fallo':
    case 'pasa': {
      if (e.fase !== 'jugando' && e.fase !== 'pausa') return e;
      const letras = [...j.letras];
      letras[j.actual] = o.tipo === 'pasa' ? 'pasada' : o.tipo;
      const jugador: Jugador = {
        ...j,
        letras,
        actual: siguienteLetra(letras, j.actual),
        ultima: { letra: j.actual, resultado: o.tipo },
      };
      const s = { ...e, jugadores: conJugador(e, e.turno, jugador) };
      return o.tipo === 'acierto' && quedanLetras(jugador) ? s : cerrarTurno(s);
    }
    case 'pausa':
      return e.fase === 'jugando' ? { ...e, fase: 'pausa' } : e;
    case 'reanudar':
      return e.fase === 'pausa' ? { ...e, fase: 'jugando' } : e;
    case 'terminar':
      return e.fase === 'previa' || e.fase === 'fin' ? e : { ...e, fase: 'fin' };
    case 'reiniciar':
      return {
        ...e,
        fase: 'previa',
        jugadores: [
          jugadorNuevo(e.jugadores[0].nombre, e.jugadores[0].rosco, e.duracion),
          jugadorNuevo(e.jugadores[1].nombre, e.jugadores[1].rosco, e.duracion),
        ],
      };
    case 'ajustarTiempo': {
      if (e.fase === 'previa' || e.fase === 'fin') return e;
      const k = e.jugadores[o.jugador];
      // Nunca lo deja a cero: el final por tiempo solo lo decide el reloj
      return { ...e, jugadores: conJugador(e, o.jugador, { ...k, tiempo: Math.max(1000, k.tiempo + o.segundos * 1000) }) };
    }
    case 'mostrarPregunta':
      return { ...e, mostrarPregunta: o.valor };
    case 'volumen':
      return o.canal === 'musica' ? { ...e, volMusica: o.valor } : { ...e, volEfectos: o.valor };
    case 'deshacer':
      return e; // lo resuelve la pantalla, que guarda el historial
  }
};

// Avance del reloj; no cambia `seq` salvo cuando se acaba el tiempo
export const avanzarReloj = (e: Estado, ms: number): Estado => {
  if (e.fase !== 'jugando') return e;
  const j = e.jugadores[e.turno];
  const tiempo = Math.max(0, j.tiempo - ms);
  if (tiempo > 0) return { ...e, jugadores: conJugador(e, e.turno, { ...j, tiempo }) };
  const agotado: Jugador = { ...j, tiempo: 0, ultima: { letra: j.actual, resultado: 'tiempo' } };
  return { ...cerrarTurno({ ...e, jugadores: conJugador(e, e.turno, agotado) }), seq: e.seq + 1 };
};

// Gana quien más acierta; a igualdad, quien menos falla; y si no, a quien le sobra más tiempo
export const resultadoFinal = (e: Estado): { ganador: Indice | null; motivo: string } => {
  const [a, b] = e.jugadores;
  const criterios: [number, string][] = [
    [contar(a, 'acierto') - contar(b, 'acierto'), ''],
    [contar(b, 'fallo') - contar(a, 'fallo'), 'Igualados a aciertos: gana por tener menos fallos'],
    [Math.floor(a.tiempo / 1000) - Math.floor(b.tiempo / 1000), 'Igualados a aciertos y fallos: gana por tiempo'],
  ];
  for (const [dif, motivo] of criterios) if (dif !== 0) return { ganador: dif > 0 ? 0 : 1, motivo };
  return { ganador: null, motivo: 'Mismos aciertos, mismos fallos y mismo tiempo' };
};

export const segundos = (ms: number) => Math.ceil(ms / 1000);
