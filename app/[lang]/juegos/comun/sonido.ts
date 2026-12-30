// Música y efectos originales, generados en el momento con Web Audio: sin archivos y sin derechos de autor.

const nota = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

type Tono = { f: number; t: number; dur: number; vol: number; tipo?: OscillatorType; ataque?: number; hasta?: number; filtro?: number };

const tono = (ctx: BaseAudioContext, destino: AudioNode, { f, t, dur, vol, tipo = 'sine', ataque = 0.005, hasta, filtro }: Tono) => {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(f, t);
  if (hasta) osc.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (filtro) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = filtro;
    osc.connect(lp).connect(g);
  } else {
    osc.connect(g);
  }
  g.connect(destino);
  osc.start(t);
  osc.stop(t + dur + 0.02);
};

const ruidos = new WeakMap<BaseAudioContext, AudioBuffer>();
const ruido = (ctx: BaseAudioContext, destino: AudioNode, t: number, dur: number, vol: number, tipo: BiquadFilterType, de: number, a = de) => {
  let buf = ruidos.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ruidos.set(ctx, buf);
  }
  const src = ctx.createBufferSource();
  const fil = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  src.loop = true;
  fil.type = tipo;
  fil.frequency.setValueAtTime(de, t);
  fil.frequency.exponentialRampToValueAtTime(a, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fil).connect(g).connect(destino);
  src.start(t);
  src.stop(t + dur);
};

// --- Música de fondo: 8 compases que se repiten ---
// tension: re menor (Dm Dm Bb Bb Gm Gm A A), para el rosco. alegre: do mayor (C C F F Am G C G), para los juegos por equipos.

export type Estilo = 'tension' | 'alegre';

const NEGRA: Record<Estilo, number> = { tension: 60 / 116, alegre: 60 / 134 };
export const compasDe = (estilo: Estilo) => NEGRA[estilo] * 4;
const ACORDES_ALEGRES = [
  { bajo: 36, notas: [60, 64, 67, 72] },
  { bajo: 36, notas: [60, 64, 67, 76] },
  { bajo: 41, notas: [60, 65, 69, 72] },
  { bajo: 41, notas: [60, 65, 69, 77] },
  { bajo: 45, notas: [60, 64, 69, 76] },
  { bajo: 43, notas: [59, 62, 67, 74] },
  { bajo: 36, notas: [60, 64, 67, 79] },
  { bajo: 43, notas: [59, 65, 67, 74] },
];
const MELODIA_ALEGRE = [3, -1, 2, 3, -1, 1, 2, -1, 3, -1, 2, 1, 0, -1, 1, 2];
const ACORDES = [
  { bajo: 38, notas: [62, 65, 69, 74] },
  { bajo: 38, notas: [62, 65, 69, 77] },
  { bajo: 34, notas: [62, 65, 70, 74] },
  { bajo: 34, notas: [62, 65, 70, 77] },
  { bajo: 31, notas: [62, 67, 70, 74] },
  { bajo: 31, notas: [62, 67, 70, 79] },
  { bajo: 33, notas: [61, 64, 69, 73] },
  { bajo: 33, notas: [61, 64, 69, 76] },
];
const ARPEGIO = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 2, 1];

export const programarCompas = (ctx: BaseAudioContext, destino: AudioNode, t0: number, compas: number, estilo: Estilo) => {
  if (estilo === 'alegre') compasAlegre(ctx, destino, t0, compas);
  else compasTension(ctx, destino, t0, compas);
};

const compasAlegre = (ctx: BaseAudioContext, destino: AudioNode, t0: number, compas: number) => {
  const { bajo, notas } = ACORDES_ALEGRES[compas % ACORDES_ALEGRES.length];
  const negra = NEGRA.alegre;
  for (let i = 0; i < 4; i++) {
    const t = t0 + i * negra;
    tono(ctx, destino, { f: nota(bajo + (i % 2 ? 7 : 0)), t, dur: 0.24, vol: 0.26, tipo: 'triangle' });
    for (const n of notas.slice(0, 3)) tono(ctx, destino, { f: nota(n), t: t + negra / 2, dur: 0.11, vol: 0.055, tipo: 'square', filtro: 1800 });
    if (i % 2 === 0) tono(ctx, destino, { f: 130, hasta: 48, t, dur: 0.15, vol: 0.28 });
    else ruido(ctx, destino, t, 0.09, 0.09, 'bandpass', 1900);
    ruido(ctx, destino, t + negra / 2, 0.04, 0.035, 'highpass', 7500);
  }
  MELODIA_ALEGRE.forEach((n, i) => {
    if (n >= 0) tono(ctx, destino, { f: nota(notas[n] + 12), t: t0 + (i * negra) / 4, dur: 0.18, vol: 0.06, tipo: 'triangle' });
  });
};

const compasTension = (ctx: BaseAudioContext, destino: AudioNode, t0: number, compas: number) => {
  const negra = NEGRA.tension;
  const { bajo, notas } = ACORDES[compas % ACORDES.length];
  for (let i = 0; i < 8; i++) {
    tono(ctx, destino, { f: nota(bajo + (i % 4 === 3 ? 12 : 0)), t: t0 + (i * negra) / 2, dur: 0.2, vol: 0.2, tipo: 'sawtooth', filtro: 420 });
  }
  ARPEGIO.forEach((n, i) => {
    tono(ctx, destino, { f: nota(notas[n]), t: t0 + (i * negra) / 4, dur: 0.16, vol: i % 4 === 0 ? 0.08 : 0.045, tipo: 'triangle' });
  });
  for (const n of notas.slice(0, 3)) tono(ctx, destino, { f: nota(n - 12), t: t0, dur: negra * 4, vol: 0.022, tipo: 'sawtooth', filtro: 900, ataque: 0.4 });
  for (let i = 0; i < 4; i++) {
    tono(ctx, destino, { f: 120, hasta: 45, t: t0 + i * negra, dur: 0.16, vol: 0.3 });
    ruido(ctx, destino, t0 + (i + 0.5) * negra, 0.05, 0.045, 'highpass', 7000);
  }
};

// --- Efectos ---

export type Efecto = 'acierto' | 'fallo' | 'pasa' | 'tiempo' | 'final' | 'turno' | 'aviso';

export const efecto = (ctx: BaseAudioContext, destino: AudioNode, t: number, cual: Efecto) => {
  switch (cual) {
    case 'acierto':
      [76, 83, 88].forEach((n, i) => {
        tono(ctx, destino, { f: nota(n), t: t + i * 0.08, dur: 0.6, vol: 0.3, tipo: 'triangle' });
        tono(ctx, destino, { f: nota(n + 12), t: t + i * 0.08, dur: 0.3, vol: 0.08 });
      });
      break;
    case 'fallo':
      [49, 49.35, 43].forEach(n => tono(ctx, destino, { f: nota(n), t, dur: 0.65, vol: 0.22, tipo: 'sawtooth', filtro: 1100, ataque: 0.01 }));
      break;
    case 'pasa':
      ruido(ctx, destino, t, 0.35, 0.25, 'bandpass', 500, 3500);
      tono(ctx, destino, { f: nota(69), t, dur: 0.2, vol: 0.2, tipo: 'triangle' });
      tono(ctx, destino, { f: nota(74), t: t + 0.12, dur: 0.35, vol: 0.2, tipo: 'triangle' });
      break;
    case 'turno':
      tono(ctx, destino, { f: nota(62), t, dur: 0.18, vol: 0.2, tipo: 'triangle' });
      tono(ctx, destino, { f: nota(69), t: t + 0.1, dur: 0.3, vol: 0.22, tipo: 'triangle' });
      break;
    case 'aviso':
      tono(ctx, destino, { f: 1100, t, dur: 0.07, vol: 0.18, tipo: 'square', filtro: 2500 });
      break;
    case 'tiempo':
      [69, 65, 62, 50].forEach((n, i) => tono(ctx, destino, { f: nota(n), t: t + i * 0.22, dur: i === 3 ? 1.6 : 0.3, vol: 0.3, tipo: 'triangle' }));
      tono(ctx, destino, { f: nota(38), t: t + 0.66, dur: 1.8, vol: 0.28, tipo: 'sawtooth', filtro: 500 });
      break;
    case 'final': {
      const melodia: [number, number, number][] = [[67, 0, 0.18], [67, 0.18, 0.18], [67, 0.36, 0.18], [72, 0.54, 0.45], [71, 0.99, 0.18], [72, 1.17, 0.18], [76, 1.35, 1.6]];
      melodia.forEach(([n, d, dur]) => {
        tono(ctx, destino, { f: nota(n), t: t + d, dur: dur + 0.1, vol: 0.2, tipo: 'sawtooth', filtro: 2600, ataque: 0.015 });
        tono(ctx, destino, { f: nota(n - 12), t: t + d, dur: dur + 0.1, vol: 0.13, tipo: 'triangle' });
      });
      [48, 60, 64, 67, 72].forEach(n => tono(ctx, destino, { f: nota(n), t: t + 1.35, dur: 2.4, vol: 0.1, tipo: 'sawtooth', filtro: 1800, ataque: 0.03 }));
      ruido(ctx, destino, t + 1.35, 1.6, 0.14, 'highpass', 5000);
      break;
    }
  }
};

export class Sonido {
  private ctx: AudioContext | null = null;
  private salidaMusica: GainNode | null = null;
  private salidaEfectos: GainNode | null = null;
  private pista: { estilo: Estilo; bus: GainNode; reloj: ReturnType<typeof setInterval> } | null = null;
  private compas = 0;
  private vol = { musica: 0.6, efectos: 0.9 };

  // Los navegadores solo dejan sonar después de un clic en esta misma página
  activar() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      const limitador = this.ctx.createDynamicsCompressor();
      limitador.connect(this.ctx.destination);
      this.salidaMusica = this.ctx.createGain();
      this.salidaEfectos = this.ctx.createGain();
      this.salidaMusica.connect(limitador);
      this.salidaEfectos.connect(limitador);
      this.volumen(this.vol.musica, this.vol.efectos);
    }
    void this.ctx.resume();
  }

  volumen(musica: number, efectos: number) {
    this.vol = { musica, efectos };
    if (!this.ctx) return;
    this.salidaMusica?.gain.setTargetAtTime(musica, this.ctx.currentTime, 0.05);
    this.salidaEfectos?.gain.setTargetAtTime(efectos, this.ctx.currentTime, 0.05);
  }

  sonar(cual: Efecto) {
    if (this.ctx && this.salidaEfectos) efecto(this.ctx, this.salidaEfectos, this.ctx.currentTime + 0.01, cual);
  }

  musica(estilo: Estilo | null) {
    if (!this.ctx || !this.salidaMusica || estilo === (this.pista?.estilo ?? null)) return;
    const ctx = this.ctx;
    if (this.pista) {
      const { bus, reloj } = this.pista;
      clearInterval(reloj);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      setTimeout(() => bus.disconnect(), 600);
      this.pista = null;
    }
    if (!estilo) return;
    const bus = ctx.createGain();
    bus.connect(this.salidaMusica);
    let proximo = ctx.currentTime + 0.05;
    const programar = () => {
      while (proximo < ctx.currentTime + 1.5) {
        programarCompas(ctx, bus, proximo, this.compas++, estilo);
        proximo += compasDe(estilo);
      }
    };
    programar();
    this.pista = { estilo, bus, reloj: setInterval(programar, 300) };
  }

  cerrar() {
    if (this.pista) clearInterval(this.pista.reloj);
    this.pista = null;
    void this.ctx?.close();
    this.ctx = null;
  }
}
