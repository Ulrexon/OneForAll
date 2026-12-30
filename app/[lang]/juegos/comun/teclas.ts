import type { Estado, Orden } from './global';
import { faseDe } from './global';

// Mando de emergencia: el teclado del ordenador que proyecta
export const ordenDeTecla = (e: Estado, tecla: string): Orden | null => {
  const t = tecla.toLowerCase();
  if (t === 'z') return { juego: 'sala', orden: { tipo: 'deshacer' } };
  if (t === 'm') return { juego: 'sala', orden: { tipo: 'ir', a: null } };
  if (!e.juego) {
    const a = t === '1' ? 'rosco' : t === '2' ? 'frente' : t === '3' ? 'emojis' : t === '4' ? 'testamento' : null;
    return a && { juego: 'sala', orden: { tipo: 'ir', a } };
  }
  const fase = faseDe(e);
  const reloj = t !== ' ' ? null : fase === 'jugando' ? 'pausa' : fase === 'pausa' ? 'reanudar' : null;

  switch (e.juego) {
    case 'rosco': {
      const { jugadores: [a, b], duracion, turno } = e.rosco;
      if (reloj) return { juego: 'rosco', orden: { tipo: reloj } };
      if (t === ' ' && fase === 'previa') return { juego: 'rosco', orden: { tipo: 'empezar', config: { nombres: [a.nombre, b.nombre], duracion, primero: turno, intercambiados: a.rosco === 1 } } };
      if (t === ' ' && fase === 'espera') return { juego: 'rosco', orden: { tipo: 'turno' } };
      const tipo = ({ a: 'acierto', f: 'fallo', p: 'pasa' } as const)[t];
      return tipo ? { juego: 'rosco', orden: { tipo } } : null;
    }
    case 'frente': {
      const { equipos: [a, b], duracion, cuantas, rondas, turno } = e.frente;
      if (reloj) return { juego: 'frente', orden: { tipo: reloj } };
      if (t === ' ' && fase === 'previa') return { juego: 'frente', orden: { tipo: 'empezar', config: { nombres: [a.nombre, b.nombre], duracion, cuantas, rondas, primero: turno } } };
      if (t === ' ' && fase === 'espera') return { juego: 'frente', orden: { tipo: 'turno' } };
      const tipo = ({ a: 'acierto', p: 'pasa' } as const)[t];
      return tipo ? { juego: 'frente', orden: { tipo } } : null;
    }
    case 'emojis': {
      const { nombres, duracion, cuantos } = e.emojis;
      if (reloj) return { juego: 'emojis', orden: { tipo: reloj } };
      if (t === ' ' && fase === 'previa') return { juego: 'emojis', orden: { tipo: 'empezar', config: { nombres, duracion, cuantos } } };
      if (t === ' ') return { juego: 'emojis', orden: { tipo: 'siguiente' } };
      if (t === 'p') return { juego: 'emojis', orden: { tipo: 'pista' } };
      if (t === '1' || t === '2' || t === '0') return { juego: 'emojis', orden: { tipo: 'punto', equipo: t === '0' ? null : t === '1' ? 0 : 1 } };
      return null;
    }
    case 'testamento': {
      const { nombres, primero, duracion, cuantos } = e.testamento;
      if (reloj) return { juego: 'testamento', orden: { tipo: reloj } };
      if (t === ' ' && fase === 'previa') return { juego: 'testamento', orden: { tipo: 'empezar', config: { nombres, primero, duracion, cuantos } } };
      if (t === ' ') return { juego: 'testamento', orden: { tipo: 'siguiente' } };
      return t === 'a' || t === 'n' ? { juego: 'testamento', orden: { tipo: 'responde', valor: t === 'a' ? 'antiguo' : 'nuevo' } } : null;
    }
  }
};
