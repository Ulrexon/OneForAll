import type { Estado, Orden } from './global';
import type { MensajeAMando, MensajeAPantalla } from './anfitrion';
import { Sala } from './sala';

export type VistaMando = {
  estado: Estado | null;
  puedeDeshacer: boolean;
  enLinea: boolean; // la pantalla ha contestado hace poco
  enviando: boolean;
  noLlego: boolean;
};

const REINTENTO = 500;
const INTENTOS = 8;

// El mando no decide nada: enseña el último estado que manda la pantalla y reenvía cada orden hasta que la confirma
export class Controlador {
  private vista: VistaMando = { estado: null, puedeDeshacer: false, enLinea: false, enviando: false, noLlego: false };
  private oyentes = new Set<() => void>();
  private sala: Sala | null = null;
  private latido: ReturnType<typeof setInterval> | null = null;
  private pendiente: { mensaje: Extract<MensajeAPantalla, { t: 'orden' }>; intentos: number; reloj: ReturnType<typeof setTimeout> } | null = null;
  private id = Math.random().toString(36).slice(2, 10);
  private k = 0;
  private n = 0;
  private ultimaSenal = 0;

  constructor(private codigo: string) {}

  suscribir = (f: () => void) => {
    this.oyentes.add(f);
    return () => { this.oyentes.delete(f); };
  };

  leer = () => this.vista;

  private cambiar(parche: Partial<VistaMando>) {
    this.vista = { ...this.vista, ...parche };
    this.oyentes.forEach(f => f());
  }

  abrir() {
    this.sala = new Sala(this.codigo, 'mando', this.recibir, () => this.saludar());
    void this.sala.abrir();
    this.saludar();
    this.latido = setInterval(() => {
      this.saludar();
      const enLinea = this.ultimaSenal > 0 && performance.now() - this.ultimaSenal < 6500;
      if (enLinea !== this.vista.enLinea) this.cambiar({ enLinea });
    }, 2000);
  }

  cerrar() {
    if (this.latido) clearInterval(this.latido);
    if (this.pendiente) clearTimeout(this.pendiente.reloj);
    this.pendiente = null;
    this.sala?.cerrar();
    this.sala = null;
  }

  private saludar() {
    this.sala?.enviar({ t: 'hola', mando: this.id } satisfies MensajeAPantalla);
  }

  private recibir = (m: unknown) => {
    const msg = m as MensajeAMando;
    if (msg?.t !== 'estado') return;
    this.ultimaSenal = performance.now();
    if (msg.n <= this.n) return; // copia atrasada que llega por el otro camino
    this.n = msg.n;
    const confirmada = !this.pendiente || (msg.recibidas[this.id] ?? 0) >= this.pendiente.mensaje.k;
    if (confirmada && this.pendiente) {
      clearTimeout(this.pendiente.reloj);
      this.pendiente = null;
    }
    this.cambiar({
      estado: msg.estado,
      puedeDeshacer: msg.puedeDeshacer,
      enLinea: true,
      enviando: !confirmada,
      noLlego: confirmada ? false : this.vista.noLlego,
    });
  };

  ordenar = (orden: Orden) => {
    if (!this.vista.estado) return;
    if (this.pendiente) clearTimeout(this.pendiente.reloj);
    this.pendiente = {
      mensaje: { t: 'orden', mando: this.id, k: ++this.k, seq: this.vista.estado.seq, orden },
      intentos: 0,
      reloj: setTimeout(() => undefined, 0),
    };
    this.cambiar({ enviando: true, noLlego: false });
    this.intentar();
  };

  private intentar = () => {
    const p = this.pendiente;
    if (!p) return;
    if (p.intentos++ >= INTENTOS) {
      this.pendiente = null;
      this.cambiar({ enviando: false, noLlego: true });
      return;
    }
    this.sala?.enviar(p.mensaje);
    if (this.pendiente === p) p.reloj = setTimeout(this.intentar, REINTENTO);
  };
}
