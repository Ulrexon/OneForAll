import { CABECERA_ALABANZA, CABECERA_ORACION } from './config';

export type EntradaOracion = { id: string; fecha: string; nombre: string };

export type EntradaAlabanza = {
  id: string;
  fecha: string;
  // Sustituye a "DD/MM" en el cartel, para rangos como "06, 07 y 08/11"
  fechaTexto: string;
  modo: 'normal' | 'especial';
  preside: string;
  comparte: string;
  cita: string;
  tituloPasaje: string;
  temaLibre: boolean;
  tituloEspecial: string;
  lineaEspecial: string;
};

export type Cabecera = { titulo: string; detalle: string };

export type Calendario = {
  version: 1;
  anio: number;
  mes: number; // 0-11
  cabeceraOracion: Cabecera;
  cabeceraAlabanza: Cabecera;
  oracion: EntradaOracion[];
  alabanza: EntradaAlabanza[];
};

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const JUEVES = 4;
export const DOMINGO = 0;

export const nuevoId = () => Math.random().toString(36).slice(2, 10);

const pad = (n: number) => String(n).padStart(2, '0');

// Las fechas se guardan como "YYYY-MM-DD" en hora local, sin pasar por toISOString (que cambia el día por la zona horaria)
export const isoFecha = (anio: number, mes: number, dia: number) => `${anio}-${pad(mes + 1)}-${pad(dia)}`;

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

export const diaSemana = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

export const ddmm = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
};

export const porFecha = <T extends { fecha: string }>(a: T, b: T) => a.fecha.localeCompare(b.fecha);

export const diasDelMes = (anio: number, mes: number, weekday: number) => {
  const res: string[] = [];
  const d = new Date(anio, mes, 1);
  while (d.getMonth() === mes) {
    if (d.getDay() === weekday) res.push(isoFecha(anio, mes, d.getDate()));
    d.setDate(d.getDate() + 1);
  }
  return res;
};

export const entradaOracionVacia = (fecha: string): EntradaOracion => ({ id: nuevoId(), fecha, nombre: '' });

export const entradaAlabanzaVacia = (fecha: string, modo: EntradaAlabanza['modo'] = 'normal'): EntradaAlabanza => ({
  id: nuevoId(),
  fecha,
  fechaTexto: '',
  modo,
  preside: '',
  comparte: '',
  cita: '',
  tituloPasaje: '',
  temaLibre: false,
  tituloEspecial: '',
  lineaEspecial: '',
});

export const generarCalendario = (anio: number, mes: number): Calendario => ({
  version: 1,
  anio,
  mes,
  cabeceraOracion: { ...CABECERA_ORACION },
  cabeceraAlabanza: { ...CABECERA_ALABANZA },
  oracion: diasDelMes(anio, mes, JUEVES).map(entradaOracionVacia),
  alabanza: diasDelMes(anio, mes, DOMINGO).map(f => entradaAlabanzaVacia(f)),
});

const texto = (v: unknown) => (typeof v === 'string' ? v : '');

const cabecera = (v: unknown, def: Cabecera): Cabecera => {
  const o = (v ?? {}) as Record<string, unknown>;
  return { titulo: typeof o.titulo === 'string' ? o.titulo : def.titulo, detalle: typeof o.detalle === 'string' ? o.detalle : def.detalle };
};

// Normaliza datos de un JSON importado o de localStorage; devuelve null si no es un calendario
export const validarCalendario = (data: unknown): Calendario | null => {
  if (!data || typeof data !== 'object') return null;
  const o = data as Record<string, unknown>;
  const anio = Number(o.anio);
  const mes = Number(o.mes);
  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100 || !Number.isInteger(mes) || mes < 0 || mes > 11) return null;
  if (!Array.isArray(o.oracion) || !Array.isArray(o.alabanza)) return null;

  const oracion = o.oracion
    .map(e => (e ?? {}) as Record<string, unknown>)
    .filter(e => FECHA_RE.test(texto(e.fecha)))
    .map(e => ({ id: texto(e.id) || nuevoId(), fecha: texto(e.fecha), nombre: texto(e.nombre) }));

  const alabanza = o.alabanza
    .map(e => (e ?? {}) as Record<string, unknown>)
    .filter(e => FECHA_RE.test(texto(e.fecha)))
    .map(e => ({
      id: texto(e.id) || nuevoId(),
      fecha: texto(e.fecha),
      fechaTexto: texto(e.fechaTexto),
      modo: e.modo === 'especial' ? 'especial' as const : 'normal' as const,
      preside: texto(e.preside),
      comparte: texto(e.comparte),
      cita: texto(e.cita),
      tituloPasaje: texto(e.tituloPasaje),
      temaLibre: e.temaLibre === true,
      tituloEspecial: texto(e.tituloEspecial),
      lineaEspecial: texto(e.lineaEspecial),
    }));

  return {
    version: 1,
    anio,
    mes,
    cabeceraOracion: cabecera(o.cabeceraOracion, CABECERA_ORACION),
    cabeceraAlabanza: cabecera(o.cabeceraAlabanza, CABECERA_ALABANZA),
    oracion,
    alabanza,
  };
};

const claveBorrador = (anio: number, mes: number) => `generador-calendario:${anio}-${pad(mes + 1)}`;

export const cargarBorrador = (anio: number, mes: number): Calendario | null => {
  try {
    const raw = localStorage.getItem(claveBorrador(anio, mes));
    return raw ? validarCalendario(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

export const guardarBorrador = (cal: Calendario) => {
  try {
    localStorage.setItem(claveBorrador(cal.anio, cal.mes), JSON.stringify(cal));
  } catch {
    // Sin localStorage (modo privado, cuota llena…) la herramienta sigue funcionando sin borrador
  }
};

export const nombreArchivo = (cal: Calendario) => `programa-calendario-${MESES[cal.mes]}-${cal.anio}`;
