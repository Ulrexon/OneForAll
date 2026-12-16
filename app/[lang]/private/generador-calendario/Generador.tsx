"use client";

import React, { useState, useEffect, useRef } from 'react';
import Cartel from './Cartel';
import { NOMBRES } from './config';
import {
  type Calendario, type EntradaAlabanza, type EntradaOracion, type Cabecera,
  DIAS, JUEVES, MESES, cargarBorrador, diaSemana, entradaAlabanzaVacia, entradaOracionVacia,
  generarCalendario, guardarBorrador, isoFecha, nombreArchivo, porFecha, validarCalendario,
} from './calendario';

const ANCHO_CARTEL = 1600;
const DATALIST_ID = 'nombres-calendario';

const calendarioInicial = (): Calendario => {
  // Por defecto, el mes siguiente: el cartel se prepara antes de que empiece
  const hoy = new Date();
  const mes = (hoy.getMonth() + 1) % 12;
  const anio = hoy.getFullYear() + (hoy.getMonth() === 11 ? 1 : 0);
  return cargarBorrador(anio, mes) ?? generarCalendario(anio, mes);
};

const descargar = (href: string, nombre: string) => {
  const a = document.createElement('a');
  a.href = href;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
};

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#204267] focus:ring-2 focus:ring-[#204267]/20 disabled:bg-slate-100 disabled:text-slate-400';
const etiqueta = 'mb-1 block text-xs font-semibold text-slate-600';
const botonSecundario = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50';
const botonQuitar = 'shrink-0 rounded-lg px-2.5 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50';

const Seccion = ({ titulo, children, acciones }: { titulo: string; children: React.ReactNode; acciones?: React.ReactNode }) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-base font-bold text-slate-900">{titulo}</h2>
      {acciones}
    </div>
    {children}
  </section>
);

const EditorCabecera = ({ valor, onChange, ejemplo }: { valor: Cabecera; onChange: (c: Cabecera) => void; ejemplo: string }) => (
  <div className="grid grid-cols-[1fr_10rem] gap-2">
    <div>
      <label className={etiqueta}>{ejemplo} · negrita</label>
      <input className={input} value={valor.titulo} onChange={e => onChange({ ...valor, titulo: e.target.value })} />
    </div>
    <div>
      <label className={etiqueta}>Detalle</label>
      <input className={input} value={valor.detalle} onChange={e => onChange({ ...valor, detalle: e.target.value })} />
    </div>
  </div>
);

export default function Generador() {
  const [cal, setCal] = useState<Calendario>(calendarioInicial);
  const [exportando, setExportando] = useState<'png' | 'pdf' | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [escala, setEscala] = useState(0.5);
  const [alto, setAlto] = useState(960);

  const contenedorRef = useRef<HTMLDivElement>(null);
  const cartelRef = useRef<HTMLDivElement>(null);
  const importarRef = useRef<HTMLInputElement>(null);

  // Borrador automático por mes
  useEffect(() => { guardarBorrador(cal); }, [cal]);

  // Escala la vista previa al ancho disponible y sigue la altura real del cartel
  useEffect(() => {
    const medir = () => {
      if (contenedorRef.current) setEscala(contenedorRef.current.clientWidth / ANCHO_CARTEL);
      if (cartelRef.current) setAlto(cartelRef.current.offsetHeight);
    };
    const ro = new ResizeObserver(medir);
    if (contenedorRef.current) ro.observe(contenedorRef.current);
    if (cartelRef.current) ro.observe(cartelRef.current);
    medir();
    return () => ro.disconnect();
  }, []);

  const cambiarMes = (anio: number, mes: number) => {
    setAviso(null);
    setCal(cargarBorrador(anio, mes) ?? generarCalendario(anio, mes));
  };

  const reiniciarMes = () => {
    if (!window.confirm(`¿Vaciar ${MESES[cal.mes]} ${cal.anio} y volver a generar los jueves y domingos? Se perderá lo escrito en este mes.`)) return;
    setCal(generarCalendario(cal.anio, cal.mes));
  };

  // --- Oración ---
  const editarOracion = (id: string, patch: Partial<EntradaOracion>) =>
    setCal(c => ({ ...c, oracion: c.oracion.map(e => (e.id === id ? { ...e, ...patch } : e)) }));
  const quitarOracion = (id: string) => setCal(c => ({ ...c, oracion: c.oracion.filter(e => e.id !== id) }));
  const anadirOracion = () => setCal(c => {
    const ultima = [...c.oracion].sort(porFecha).at(-1);
    let fecha = isoFecha(c.anio, c.mes, 1);
    if (ultima) {
      const [y, m, d] = ultima.fecha.split('-').map(Number);
      const siguiente = new Date(y, m - 1, d + 7);
      fecha = isoFecha(siguiente.getFullYear(), siguiente.getMonth(), siguiente.getDate());
    }
    return { ...c, oracion: [...c.oracion, entradaOracionVacia(fecha)].sort(porFecha) };
  });

  // --- Alabanza ---
  const editarAlabanza = (id: string, patch: Partial<EntradaAlabanza>) =>
    setCal(c => ({ ...c, alabanza: c.alabanza.map(e => (e.id === id ? { ...e, ...patch } : e)) }));
  const quitarAlabanza = (id: string) => setCal(c => ({ ...c, alabanza: c.alabanza.filter(e => e.id !== id) }));
  const anadirAlabanza = (modo: EntradaAlabanza['modo']) => setCal(c => {
    const ultima = [...c.alabanza].sort(porFecha).at(-1);
    const fecha = ultima?.fecha ?? isoFecha(c.anio, c.mes, 1);
    return { ...c, alabanza: [...c.alabanza, entradaAlabanzaVacia(fecha, modo)].sort(porFecha) };
  });

  // --- Exportar / importar JSON ---
  const exportarJson = () => {
    const blob = new Blob([JSON.stringify(cal, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    descargar(url, `${nombreArchivo(cal)}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importarJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const datos = validarCalendario(JSON.parse(await file.text()));
      if (!datos) throw new Error('formato');
      setCal(datos);
      setAviso({ tipo: 'ok', texto: `Importado ${MESES[datos.mes]} ${datos.anio}.` });
    } catch {
      setAviso({ tipo: 'error', texto: 'Ese archivo no es un calendario válido exportado desde esta página.' });
    } finally {
      if (importarRef.current) importarRef.current.value = '';
    }
  };

  // --- Descargar imagen / PDF ---
  const exportar = async (tipo: 'png' | 'pdf') => {
    const nodo = cartelRef.current;
    if (!nodo || exportando) return;
    setExportando(tipo);
    setAviso(null);
    try {
      await document.fonts.ready;
      await Promise.all(Array.from(nodo.querySelectorAll('img')).map(img => img.decode().catch(() => undefined)));

      const { toPng, getFontEmbedCSS } = await import('html-to-image');
      const opciones = {
        pixelRatio: 2,
        width: nodo.offsetWidth,
        height: nodo.offsetHeight,
        backgroundColor: '#f2e2c3',
        fontEmbedCSS: await getFontEmbedCSS(nodo),
      };
      // Safari a veces deja las imágenes en blanco en la primera captura: se hace una de calentamiento
      if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) await toPng(nodo, opciones);
      const png = await toPng(nodo, opciones);

      if (tipo === 'png') {
        descargar(png, `${nombreArchivo(cal)}.png`);
      } else {
        const { jsPDF } = await import('jspdf');
        const w = nodo.offsetWidth;
        const h = nodo.offsetHeight;
        const pdf = new jsPDF({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'px', format: [w, h], hotfixes: ['px_scaling'], compress: true });
        pdf.addImage(png, 'PNG', 0, 0, w, h);
        pdf.save(`${nombreArchivo(cal)}.pdf`);
      }
    } catch (err) {
      console.error(err);
      setAviso({ tipo: 'error', texto: 'No se ha podido generar el archivo. Recarga la página e inténtalo de nuevo.' });
    } finally {
      setExportando(null);
    }
  };

  const anioActual = new Date().getFullYear();
  const anios = Array.from(new Set([anioActual - 1, anioActual, anioActual + 1, anioActual + 2, cal.anio])).sort();

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-100 font-sans text-slate-900">
      <datalist id={DATALIST_ID}>
        {NOMBRES.map(n => <option key={n} value={n} />)}
      </datalist>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Generador del cartel «Programa calendario»</h1>
            <p className="text-xs text-slate-500">Los cambios se guardan solos en este navegador, por mes.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportarJson} className={botonSecundario}>Exportar mes (JSON)</button>
            <button onClick={() => importarRef.current?.click()} className={botonSecundario}>Importar JSON</button>
            <input ref={importarRef} type="file" accept="application/json,.json" className="hidden" onChange={e => importarJson(e.target.files?.[0])} />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1800px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(360px,480px)_minmax(0,1fr)]">
        {/* Editor */}
        <div className="flex flex-col gap-5">
          {aviso && (
            <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${aviso.tipo === 'ok' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
              {aviso.texto}
            </div>
          )}

          <Seccion titulo="Mes y año" acciones={<button onClick={reiniciarMes} className="text-xs font-semibold text-slate-500 hover:text-red-600">Reiniciar mes</button>}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={etiqueta}>Mes</label>
                <select className={input} value={cal.mes} onChange={e => cambiarMes(cal.anio, Number(e.target.value))}>
                  {MESES.map((m, i) => <option key={m} value={i}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className={etiqueta}>Año</label>
                <select className={input} value={cal.anio} onChange={e => cambiarMes(Number(e.target.value), cal.mes)}>
                  {anios.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
            </div>
          </Seccion>

          <Seccion titulo="Cabeceras">
            <div className="flex flex-col gap-3">
              <EditorCabecera ejemplo="Oración" valor={cal.cabeceraOracion} onChange={c => setCal(p => ({ ...p, cabeceraOracion: c }))} />
              <EditorCabecera ejemplo="Alabanza" valor={cal.cabeceraAlabanza} onChange={c => setCal(p => ({ ...p, cabeceraAlabanza: c }))} />
            </div>
          </Seccion>

          <Seccion titulo="Oración (jueves)" acciones={<button onClick={anadirOracion} className={botonSecundario}>+ Añadir fecha</button>}>
            <div className="flex flex-col gap-2">
              {cal.oracion.length === 0 && <p className="text-sm text-slate-500">No hay fechas de oración.</p>}
              {cal.oracion.map(e => {
                const dia = diaSemana(e.fecha);
                return (
                  <div key={e.id} className="flex items-start gap-2">
                    <div className="w-[9.5rem] shrink-0">
                      <input type="date" className={input} value={e.fecha} onChange={ev => ev.target.value && editarOracion(e.id, { fecha: ev.target.value })} />
                      {dia !== JUEVES && <p className="mt-1 text-xs font-semibold text-amber-700">Saldrá «({DIAS[dia]})»</p>}
                    </div>
                    <input className={input} list={DATALIST_ID} placeholder="Nombre" value={e.nombre} onChange={ev => editarOracion(e.id, { nombre: ev.target.value })} />
                    <button onClick={() => quitarOracion(e.id)} className={botonQuitar} title="Quitar fecha">✕</button>
                  </div>
                );
              })}
            </div>
          </Seccion>

          <Seccion titulo="Alabanza (domingos)">
            <div className="flex flex-col gap-4">
              {cal.alabanza.length === 0 && <p className="text-sm text-slate-500">No hay entradas de alabanza.</p>}
              {cal.alabanza.map(e => (
                <div key={e.id} className={`rounded-xl border p-3 ${e.modo === 'especial' ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-slate-50/60'}`}>
                  <div className="mb-3 flex items-start gap-2">
                    <div className="w-[9.5rem] shrink-0">
                      <label className={etiqueta}>Fecha</label>
                      <input type="date" className={input} value={e.fecha} onChange={ev => ev.target.value && editarAlabanza(e.id, { fecha: ev.target.value })} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <label className={etiqueta}>Texto de fecha (opcional)</label>
                      <input className={input} placeholder="06, 07 y 08/11" value={e.fechaTexto} onChange={ev => editarAlabanza(e.id, { fechaTexto: ev.target.value })} />
                    </div>
                    <button onClick={() => quitarAlabanza(e.id)} className={`${botonQuitar} mt-5`} title="Quitar entrada">✕</button>
                  </div>

                  <div className="mb-3 inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-semibold">
                    {(['normal', 'especial'] as const).map(modo => (
                      <button
                        key={modo}
                        onClick={() => editarAlabanza(e.id, { modo })}
                        className={`rounded-md px-3 py-1.5 transition ${e.modo === modo ? 'bg-[#204267] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                      >
                        {modo === 'normal' ? 'Normal' : 'Especial'}
                      </button>
                    ))}
                  </div>

                  {e.modo === 'normal' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={etiqueta}>Preside (11h)</label>
                        <input className={input} list={DATALIST_ID} value={e.preside} onChange={ev => editarAlabanza(e.id, { preside: ev.target.value })} />
                      </div>
                      <div>
                        <label className={etiqueta}>Comparte (12h)</label>
                        <input className={input} list={DATALIST_ID} value={e.comparte} onChange={ev => editarAlabanza(e.id, { comparte: ev.target.value })} />
                      </div>
                      <div>
                        <label className={etiqueta}>Cita bíblica (opcional)</label>
                        <input className={input} placeholder="Mateo 8:1-17" disabled={e.temaLibre} value={e.cita} onChange={ev => editarAlabanza(e.id, { cita: ev.target.value })} />
                      </div>
                      <label className="mt-5 flex items-center gap-2 text-sm font-medium text-slate-700">
                        <input type="checkbox" className="h-4 w-4 accent-[#204267]" checked={e.temaLibre} onChange={ev => editarAlabanza(e.id, { temaLibre: ev.target.checked })} />
                        Tema libre
                      </label>
                      <div className="col-span-2">
                        <label className={etiqueta}>Título del pasaje (opcional)</label>
                        <input className={input} placeholder="Jesús sana a muchos" value={e.tituloPasaje} onChange={ev => editarAlabanza(e.id, { tituloPasaje: ev.target.value })} />
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-2">
                      <div>
                        <label className={etiqueta}>Título (sale en mayúsculas)</label>
                        <input className={input} placeholder="RETIRO IGLESIA EN VIC" value={e.tituloEspecial} onChange={ev => editarAlabanza(e.id, { tituloEspecial: ev.target.value })} />
                      </div>
                      <div>
                        <label className={etiqueta}>Línea de debajo (opcional)</label>
                        <input className={input} placeholder="Conferenciante: Luis Delas" value={e.lineaEspecial} onChange={ev => editarAlabanza(e.id, { lineaEspecial: ev.target.value })} />
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <button onClick={() => anadirAlabanza('normal')} className={botonSecundario}>+ Añadir domingo</button>
                <button onClick={() => anadirAlabanza('especial')} className={botonSecundario}>+ Añadir evento especial</button>
              </div>
            </div>
          </Seccion>
        </div>

        {/* Vista previa */}
        <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">Vista previa</h2>
            <div className="flex gap-2">
              <button onClick={() => exportar('pdf')} disabled={!!exportando} className={botonSecundario}>
                {exportando === 'pdf' ? 'Generando…' : 'Descargar PDF'}
              </button>
              <button
                onClick={() => exportar('png')}
                disabled={!!exportando}
                className="rounded-lg bg-[#204267] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
              >
                {exportando === 'png' ? 'Generando…' : 'Descargar imagen'}
              </button>
            </div>
          </div>
          <div ref={contenedorRef} className="w-full overflow-hidden rounded-xl shadow-lg ring-1 ring-black/5" style={{ height: alto * escala }}>
            <div style={{ width: ANCHO_CARTEL, transform: `scale(${escala})`, transformOrigin: 'top left' }}>
              <Cartel ref={cartelRef} calendario={cal} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
