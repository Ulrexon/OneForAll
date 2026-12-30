import * as rosco from '../rosco/juego';
import * as frente from '../frente/juego';
import * as emojis from '../emojis/juego';
import * as testamento from '../testamento/juego';
import type { Efecto } from './sonido';

export type Juego = 'rosco' | 'frente' | 'emojis' | 'testamento';

export const JUEGOS: { id: Juego; nombre: string; texto: string }[] = [
  { id: 'rosco', nombre: 'El Rosco Bíblico', texto: 'Dos participantes y un rosco de la A a la Z para cada uno.' },
  { id: 'frente', nombre: '¿Quién lo tiene en la frente?', texto: 'Uno adivina de espaldas a la pantalla y su equipo le ayuda.' },
  { id: 'emojis', nombre: 'Emojis bíblicos', texto: 'Una historia de la Biblia en emojis. Gana quien antes la diga.' },
  { id: 'testamento', nombre: '¿Antiguo o Nuevo Testamento?', texto: 'Sale un versículo y hay que decir de qué Testamento es.' },
];

export type Estado = {
  seq: number; // sube con cada jugada: una orden repetida o atrasada no puede puntuar dos veces
  juego: Juego | null; // null es el menú
  volMusica: number;
  volEfectos: number;
  rosco: rosco.Estado;
  frente: frente.Estado;
  emojis: emojis.Estado;
  testamento: testamento.Estado;
};

export type OrdenDeJuego =
  | { juego: 'rosco'; orden: rosco.Orden }
  | { juego: 'frente'; orden: frente.Orden }
  | { juego: 'emojis'; orden: emojis.Orden }
  | { juego: 'testamento'; orden: testamento.Orden };

export type OrdenDeSala =
  | { tipo: 'ir'; a: Juego | null }
  | { tipo: 'volumen'; canal: 'musica' | 'efectos'; valor: number }
  | { tipo: 'deshacer' };

export type Orden = OrdenDeJuego | { juego: 'sala'; orden: OrdenDeSala };

export const estadoInicial = (): Estado => ({
  seq: 0,
  juego: null,
  volMusica: 0.6,
  volEfectos: 0.9,
  rosco: rosco.estadoInicial(),
  frente: frente.estadoInicial(),
  emojis: emojis.estadoInicial(),
  testamento: testamento.estadoInicial(),
});

export const faseDe = (e: Estado) => (e.juego ? e[e.juego].fase : null);

export const relojDe = (e: Estado) =>
  !e.juego ? 0 : e.juego === 'rosco' ? e.rosco.jugadores[e.rosco.turno].tiempo : e[e.juego].tiempo;

const con = <J extends Juego>(e: Estado, j: J, parte: Estado[J]): Estado => (parte === e[j] ? e : { ...e, [j]: parte });

export const aplicarJuego = (e: Estado, o: OrdenDeJuego): Estado => {
  if (o.juego !== e.juego) return e; // orden de un juego que ya no está en pantalla
  switch (o.juego) {
    case 'rosco': return con(e, 'rosco', rosco.aplicar(e.rosco, o.orden));
    case 'frente': return con(e, 'frente', frente.aplicar(e.frente, o.orden));
    case 'emojis': return con(e, 'emojis', emojis.aplicar(e.emojis, o.orden));
    case 'testamento': return con(e, 'testamento', testamento.aplicar(e.testamento, o.orden));
  }
};

export const avanzar = (e: Estado, ms: number): Estado => {
  switch (e.juego) {
    case 'rosco': return con(e, 'rosco', rosco.avanzarReloj(e.rosco, ms));
    case 'frente': return con(e, 'frente', frente.avanzarReloj(e.frente, ms));
    case 'emojis': return con(e, 'emojis', emojis.avanzarReloj(e.emojis, ms));
    case 'testamento': return con(e, 'testamento', testamento.avanzarReloj(e.testamento, ms));
    case null: return e;
  }
};

// Al salir al menú, recargar la página o deshacer, el reloj queda parado
export const pausar = (e: Estado): Estado =>
  e.juego && faseDe(e) === 'jugando' ? { ...e, [e.juego]: { ...e[e.juego], fase: 'pausa' } } : e;

// `e` es el estado que ha quedado después de la orden
export const efectoDe = ({ juego, orden }: Orden, e: Estado): Efecto | null => {
  switch (orden.tipo) {
    case 'acierto': case 'fallo': case 'pasa': case 'turno': return orden.tipo;
    case 'siguiente': case 'ir': return 'turno';
    case 'punto': return orden.equipo === null ? 'fallo' : 'acierto';
    case 'responde': return testamento.acertada(e.testamento) ? 'acierto' : 'fallo';
    case 'pista': return 'pasa';
    case 'volumen': return juego === 'sala' && orden.canal === 'efectos' ? 'acierto' : null;
    default: return null;
  }
};
