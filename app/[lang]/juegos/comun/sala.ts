import type { MqttClient } from 'mqtt';

// Une la pantalla y el mando sin servidor propio:
//  - En el mismo ordenador, por BroadcastChannel (funciona sin internet).
//  - Entre dispositivos, por dos brokers MQTT públicos a la vez, por si uno se cae.
// Los mensajes van cifrados con una clave que sale del código de sala, y ese código solo viaja en el QR.

const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export type Papel = 'pantalla' | 'mando';

export const codigoNuevo = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), n => ALFABETO[n % ALFABETO.length]).join('');

export const codigoValido = (c: string) => /^[A-Z2-9]{12}$/.test(c);

const huella = async (texto: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)));

export class Sala {
  private clientes: MqttClient[] = [];
  private canal: BroadcastChannel | null = null;
  private clave: CryptoKey | null = null;
  private tema = '';
  private cerrada = false;

  constructor(
    private codigo: string,
    private papel: Papel,
    private alRecibir: (mensaje: unknown) => void,
    private alCambiarRed: (conectados: number) => void,
  ) {}

  async abrir() {
    const otro: Papel = this.papel === 'pantalla' ? 'mando' : 'pantalla';

    if (typeof BroadcastChannel !== 'undefined') {
      this.canal = new BroadcastChannel(`juegos-${this.codigo}`);
      this.canal.onmessage = ev => {
        if (ev.data?.para === this.papel) this.alRecibir(ev.data.mensaje);
      };
    }

    const [bytesClave, bytesTema, { default: mqtt }] = await Promise.all([
      huella(`clave:${this.codigo}`),
      huella(`sala:${this.codigo}`),
      import('mqtt'),
    ]);
    const clave = await crypto.subtle.importKey('raw', bytesClave, 'AES-GCM', false, ['encrypt', 'decrypt']);
    if (this.cerrada) return;
    this.clave = clave;
    const base = `juegos/${Array.from(bytesTema.slice(0, 12), b => b.toString(16).padStart(2, '0')).join('')}`;
    this.tema = `${base}/${otro}`;

    document.addEventListener('visibilitychange', this.alVolver);
    this.clientes = BROKERS.map(url => {
      const cliente = mqtt.connect(url, { reconnectPeriod: 2000, connectTimeout: 8000, keepalive: 15, queueQoSZero: false });
      const avisar = () => this.alCambiarRed(this.clientes.filter(c => c.connected).length);
      cliente.on('connect', () => {
        cliente.subscribe(`${base}/${this.papel}`);
        avisar();
      });
      cliente.on('close', avisar);
      cliente.on('error', () => undefined); // mqtt reintenta solo
      cliente.on('message', (_tema, datos) => { void this.descifrar(new Uint8Array(datos)); });
      return cliente;
    });
  }

  // Al desbloquear el móvil, reconecta en el acto en vez de esperar al siguiente reintento
  private alVolver = () => {
    if (document.visibilityState === 'visible') this.clientes.forEach(c => { if (!c.connected) c.reconnect(); });
  };

  private async descifrar(datos: Uint8Array) {
    if (!this.clave || datos.length < 13) return;
    try {
      const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: datos.slice(0, 12) }, this.clave, datos.slice(12));
      if (!this.cerrada) this.alRecibir(JSON.parse(new TextDecoder().decode(claro)));
    } catch {
      // Mensaje ajeno a esta sala: se ignora
    }
  }

  enviar(mensaje: unknown) {
    if (this.cerrada) return;
    this.canal?.postMessage({ para: this.papel === 'pantalla' ? 'mando' : 'pantalla', mensaje });
    void this.enviarPorRed(mensaje);
  }

  private async enviarPorRed(mensaje: unknown) {
    if (!this.clave || !this.clientes.some(c => c.connected)) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.clave, new TextEncoder().encode(JSON.stringify(mensaje))));
    const paquete = new Uint8Array(12 + cifrado.length);
    paquete.set(iv);
    paquete.set(cifrado, 12);
    for (const c of this.clientes) if (c.connected) c.publish(this.tema, paquete as Buffer);
  }

  cerrar() {
    this.cerrada = true;
    document.removeEventListener('visibilitychange', this.alVolver);
    this.canal?.close();
    this.clientes.forEach(c => c.end(true));
  }
}
