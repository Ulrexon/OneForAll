import { type Estado, type Orden, aplicar, avanzarReloj, estadoInicial, segundos } from './juego';
import { LETRAS } from './preguntas';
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

const CLAVE = 'rosco-partida';
const SIN_SEQ: Orden['tipo'][] = ['configurar', 'mostrarPregunta', 'volumen'];
const CON_HISTORIAL: Orden['tipo'][] = ['turno', 'acierto', 'fallo', 'pasa', 'terminar', 'ajustarTiempo'];

const leerGuardada = (): { codigo: string; estado: Estado; historial: Estado[] } | null => {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (!g || !codigoValido(g.codigo) || g.estado?.jugadores?.[1]?.letras?.length !== LETRAS.length) return null;
    // Si se recarga la página a mitad de turno, el reloj vuelve parado
    const estado: Estado = g.estado.fase === 'jugando' ? { ...g.estado, fase: 'pausa' } : g.estado;
    return { codigo: g.codigo, estado, historial: Array.isArray(g.historial) ? g.historial : [] };
  } catch {
    return null;
  }
};

// La pantalla tiene la única copia buena de la partida: aplica las órdenes, lleva el reloj y avisa a los mandos
export class Partida {
  private vista: VistaPantalla;
  private historial: Estado[];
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
    this.historial = g?.historial ?? [];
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
      this.pestanas = new BroadcastChannel('rosco-pantallas');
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
    const { volMusica, volEfectos, fase } = this.vista.estado;
    this.sonido.volumen(volMusica, volEfectos);
    this.sonido.activar();
    this.sonido.musica(fase === 'jugando');
  }

  private latido = () => {
    const ahora = performance.now();
    // El tope evita que el reloj salte si el ordenador se queda colgado o se suspende
    const ms = Math.min(ahora - this.ultimaMarca, 1500);
    this.ultimaMarca = ahora;

    const antes = this.vista.estado;
    const despues = avanzarReloj(antes, ms);
    if (despues !== antes) {
      const s0 = segundos(antes.jugadores[antes.turno].tiempo);
      const s1 = segundos(despues.jugadores[antes.turno].tiempo);
      if (s1 === 0) {
        this.apuntar(antes);
        this.poner(despues);
        this.sonido.sonar('tiempo');
        if (despues.fase === 'fin') this.celebrar(1800);
      } else {
        this.vista = { ...this.vista, estado: despues };
        if (s1 !== s0) {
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
      if (SIN_SEQ.includes(msg.orden.tipo) || msg.seq === this.vista.estado.seq) this.ordenar(msg.orden);
    }
    this.publicar();
  };

  ordenar(o: Orden) {
    const antes = this.vista.estado;

    if (o.tipo === 'deshacer') {
      const previo = this.historial.pop();
      if (!previo) return;
      if (this.avisoFinal) clearTimeout(this.avisoFinal);
      this.poner({
        ...previo,
        fase: previo.fase === 'jugando' ? 'pausa' : previo.fase,
        seq: antes.seq + 1,
        mostrarPregunta: antes.mostrarPregunta,
        volMusica: antes.volMusica,
        volEfectos: antes.volEfectos,
      });
      return;
    }

    const despues = aplicar(antes, o);
    if (despues === antes) return;
    if (CON_HISTORIAL.includes(o.tipo)) this.apuntar(antes);
    if (o.tipo === 'empezar' || o.tipo === 'reiniciar') this.historial = [];
    if (o.tipo === 'reiniciar' && this.avisoFinal) clearTimeout(this.avisoFinal);
    this.poner(despues);

    if (o.tipo === 'acierto' || o.tipo === 'fallo' || o.tipo === 'pasa' || o.tipo === 'turno') this.sonido.sonar(o.tipo);
    if (o.tipo === 'volumen') {
      this.sonido.volumen(despues.volMusica, despues.volEfectos);
      if (o.canal === 'efectos') this.sonido.sonar('acierto');
    }
    if (despues.fase === 'fin' && antes.fase !== 'fin') this.celebrar(o.tipo === 'terminar' ? 0 : 1200);
  }

  private celebrar(espera: number) {
    this.avisoFinal = setTimeout(() => this.sonido.sonar('final'), espera);
  }

  private apuntar(e: Estado) {
    this.historial = [...this.historial, e].slice(-20);
  }

  private poner(estado: Estado) {
    this.sonido.musica(estado.fase === 'jugando');
    this.cambiar({ estado });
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
      puedeDeshacer: this.historial.length > 0,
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
