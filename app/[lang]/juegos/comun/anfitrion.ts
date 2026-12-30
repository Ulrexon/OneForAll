import { type Estado, type Juego, type Orden, aplicarJuego, avanzar, efectoDe, estadoInicial, faseDe, pausar, relojDe } from './global';
import { segundos } from '../rosco/juego';
import { LETRAS } from '../rosco/preguntas';
import { ACERTIJOS } from '../emojis/acertijos';
import { TARJETAS } from '../frente/tarjetas';
import { VERSICULOS } from '../testamento/versiculos';
import { Sala, codigoNuevo, codigoValido } from './sala';
import { Sonido } from './sonido';

export type MensajeAPantalla =
  | { t: 'hola'; mando: string }
  | { t: 'orden'; mando: string; k: number; seq: number; orden: Orden };

// `recibidas`: última orden atendida de cada mando, que sirve de acuse de recibo
export type MensajeAMando = { t: 'estado'; n: number; estado: Estado; puedeDeshacer: boolean; recibidas: Record<string, number> };

export type VistaPantalla = {
  estado: Estado;
  codigo: string;
  red: number;
  mandoConectado: boolean;
  desplazada: boolean; // se ha abierto la pantalla en otra pestaña de este navegador
};

type Historial = { [J in Juego]: Estado[J][] };

const CLAVE = 'juegos-sala';
const SIN_HISTORIAL = ['configurar', 'empezar', 'reiniciar', 'mostrarPregunta', 'pausa', 'reanudar'];
const historialVacio = (): Historial => ({ rosco: [], frente: [], emojis: [], testamento: [] });

// Órdenes que dan igual si llegan dos veces o tarde: no gastan número de jugada
const sinTurno = (o: Orden) => (o.juego === 'sala' ? o.orden.tipo !== 'deshacer' : o.orden.tipo === 'configurar' || o.orden.tipo === 'mostrarPregunta');

const leerGuardada = (): { codigo: string; estado: Estado; historial: Historial } | null => {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (!g?.estado || !codigoValido(g.codigo ?? '')) return null;
    const e: Estado = { ...estadoInicial(), ...g.estado };
    const historial: Historial = { ...historialVacio(), ...g.historial };
    const sirve: { [J in Juego]: boolean } = {
      rosco: e.rosco.jugadores[1].letras.length === LETRAS.length,
      frente: !!e.frente.rondas && e.frente.mazo.every(i => i < TARJETAS.length),
      emojis: e.emojis.lista.every(i => i < ACERTIJOS.length),
      testamento: e.testamento.lista.every(i => i < VERSICULOS.length),
    };
    // Una partida guardada con una versión anterior de un juego se descarta; el código y los demás juegos se conservan
    const nuevo = estadoInicial();
    if (!sirve.rosco) { e.rosco = nuevo.rosco; historial.rosco = []; }
    if (!sirve.frente) { e.frente = nuevo.frente; historial.frente = []; }
    if (!sirve.emojis) { e.emojis = nuevo.emojis; historial.emojis = []; }
    if (!sirve.testamento) { e.testamento = nuevo.testamento; historial.testamento = []; }
    return { codigo: g.codigo, estado: pausar(e), historial };
  } catch {
    return null;
  }
};

// La pantalla tiene la única copia buena de la partida: aplica las órdenes, lleva el reloj y avisa a los mandos
export class Anfitrion {
  private vista: VistaPantalla;
  private historial: Historial;
  private oyentes = new Set<() => void>();
  private sala: Sala | null = null;
  private sonido = new Sonido();
  private reloj: ReturnType<typeof setInterval> | null = null;
  private avisoFinal: ReturnType<typeof setTimeout> | null = null;
  private pestanas: BroadcastChannel | null = null;
  private recibidas: Record<string, number> = {};
  private ultimaMarca = 0;
  private ultimoEnvio = 0;
  private ultimoMando = 0;
  private n = 0;

  constructor() {
    const g = leerGuardada();
    this.historial = g?.historial ?? historialVacio();
    this.vista = {
      estado: g?.estado ?? estadoInicial(),
      codigo: g?.codigo ?? codigoNuevo(),
      red: 0,
      mandoConectado: false,
      desplazada: false,
    };
  }

  suscribir = (f: () => void) => {
    this.oyentes.add(f);
    return () => { this.oyentes.delete(f); };
  };

  leer = () => this.vista;

  private cambiar(parche: Partial<VistaPantalla>) {
    this.vista = { ...this.vista, ...parche };
    this.oyentes.forEach(f => f());
  }

  abrir() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.pestanas = new BroadcastChannel('juegos-pantallas');
      this.pestanas.postMessage('abierta');
      this.pestanas.onmessage = () => {
        this.cerrar();
        this.cambiar({ desplazada: true });
      };
    }
    this.abrirSala();
    this.guardar();
    this.ultimaMarca = performance.now();
    this.reloj = setInterval(this.latido, 100);
  }

  cerrar() {
    if (this.reloj) clearInterval(this.reloj);
    if (this.avisoFinal) clearTimeout(this.avisoFinal);
    this.sala?.cerrar();
    this.pestanas?.close();
    this.sonido.cerrar();
    this.sala = null;
  }

  private abrirSala() {
    this.sala?.cerrar();
    this.sala = new Sala(this.vista.codigo, 'pantalla', this.recibir, red => {
      this.cambiar({ red });
      this.publicar();
    });
    void this.sala.abrir();
  }

  // Deja fuera a cualquier mando emparejado con el código anterior
  renovarCodigo() {
    this.recibidas = {};
    this.ultimoMando = 0;
    this.cambiar({ codigo: codigoNuevo(), red: 0, mandoConectado: false });
    this.abrirSala();
    this.guardar();
  }

  activarSonido() {
    const { volMusica, volEfectos } = this.vista.estado;
    this.sonido.volumen(volMusica, volEfectos);
    this.sonido.activar();
    this.ponerMusica();
  }

  private ponerMusica() {
    const e = this.vista.estado;
    this.sonido.musica(faseDe(e) !== 'jugando' ? null : e.juego === 'rosco' ? 'tension' : 'alegre');
  }

  private latido = () => {
    const ahora = performance.now();
    // El tope evita que el reloj salte si el ordenador se queda colgado o se suspende
    const ms = Math.min(ahora - this.ultimaMarca, 1500);
    this.ultimaMarca = ahora;

    const antes = this.vista.estado;
    const despues = avanzar(antes, ms);
    if (despues !== antes) {
      if (faseDe(despues) !== 'jugando') {
        this.apuntar(antes);
        this.poner({ ...despues, seq: antes.seq + 1 });
        this.sonido.sonar('tiempo');
        if (faseDe(despues) === 'fin') this.celebrar(1800);
      } else {
        this.vista = { ...this.vista, estado: despues };
        const s1 = segundos(relojDe(despues));
        if (s1 !== segundos(relojDe(antes))) {
          if (s1 <= 10) this.sonido.sonar('aviso');
          this.oyentes.forEach(f => f());
          this.guardar();
          this.publicar();
        }
      }
    }

    if (ahora - this.ultimoEnvio > 2500) this.publicar();
    const mandoConectado = this.ultimoMando > 0 && ahora - this.ultimoMando < 9000;
    if (mandoConectado !== this.vista.mandoConectado) this.cambiar({ mandoConectado });
  };

  private recibir = (m: unknown) => {
    const msg = m as MensajeAPantalla;
    if (msg?.t !== 'hola' && msg?.t !== 'orden') return;
    this.ultimoMando = performance.now();
    if (msg.t === 'orden') {
      if (msg.k <= (this.recibidas[msg.mando] ?? 0)) return; // repetida: ya llegó por el otro camino
      this.recibidas[msg.mando] = msg.k;
      if (sinTurno(msg.orden) || msg.seq === this.vista.estado.seq) this.ordenar(msg.orden);
    }
    this.publicar();
  };

  ordenar(o: Orden) {
    const antes = this.vista.estado;
    if (o.juego === 'sala') {
      if (o.orden.tipo === 'deshacer') return this.deshacer();
      if (o.orden.tipo === 'ir') {
        if (o.orden.a === antes.juego) return;
        this.callarFinal();
        this.poner({ ...pausar(antes), juego: o.orden.a });
      } else {
        const { canal, valor } = o.orden;
        this.poner({ ...antes, ...(canal === 'musica' ? { volMusica: valor } : { volEfectos: valor }) });
        this.sonido.volumen(this.vista.estado.volMusica, this.vista.estado.volEfectos);
      }
      return this.sonar(o);
    }

    const despues = aplicarJuego(antes, o);
    if (despues === antes) return;
    if (!SIN_HISTORIAL.includes(o.orden.tipo)) this.apuntar(antes);
    if (o.orden.tipo === 'empezar' || o.orden.tipo === 'reiniciar') {
      this.historial = { ...this.historial, [o.juego]: [] };
      this.callarFinal();
    }
    this.poner(sinTurno(o) ? despues : { ...despues, seq: antes.seq + 1 });
    this.sonar(o);
    if (faseDe(despues) === 'fin' && faseDe(antes) !== 'fin') this.celebrar(o.orden.tipo === 'acierto' || o.orden.tipo === 'fallo' ? 1200 : 0);
  }

  private sonar(o: Orden) {
    const cual = efectoDe(o, this.vista.estado);
    if (cual) this.sonido.sonar(cual);
  }

  private deshacer() {
    const e = this.vista.estado;
    if (!e.juego) return;
    const lista = this.historial[e.juego];
    if (!lista.length) return;
    this.historial = { ...this.historial, [e.juego]: lista.slice(0, -1) };
    this.callarFinal();
    const previo: Estado = { ...e, seq: e.seq + 1, [e.juego]: lista[lista.length - 1] };
    this.poner(pausar({ ...previo, rosco: { ...previo.rosco, mostrarPregunta: e.rosco.mostrarPregunta } }));
  }

  private callarFinal() {
    if (this.avisoFinal) clearTimeout(this.avisoFinal);
  }

  private celebrar(espera: number) {
    this.avisoFinal = setTimeout(() => this.sonido.sonar('final'), espera);
  }

  private apuntar(e: Estado) {
    if (e.juego) this.historial = { ...this.historial, [e.juego]: [...this.historial[e.juego], e[e.juego]].slice(-20) };
  }

  private poner(estado: Estado) {
    this.cambiar({ estado });
    this.ponerMusica();
    this.guardar();
    this.publicar();
  }

  private publicar() {
    if (!this.sala) return;
    this.ultimoEnvio = performance.now();
    this.n = Math.max(this.n + 1, Date.now());
    const mensaje: MensajeAMando = {
      t: 'estado',
      n: this.n,
      estado: this.vista.estado,
      puedeDeshacer: !!this.vista.estado.juego && this.historial[this.vista.estado.juego].length > 0,
      recibidas: this.recibidas,
    };
    this.sala.enviar(mensaje);
  }

  private guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ codigo: this.vista.codigo, estado: this.vista.estado, historial: this.historial }));
    } catch {
      // Sin localStorage se juega igual; solo se pierde la partida al recargar
    }
  }
}
