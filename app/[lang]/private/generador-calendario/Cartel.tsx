/* eslint-disable @next/next/no-img-element -- imágenes planas del mismo dominio, para que html-to-image las incruste sin pasar por /_next/image */
import React from 'react';
import { Open_Sans } from 'next/font/google';
import styles from './Cartel.module.css';
import { type Calendario, type EntradaAlabanza, DIAS, JUEVES, MESES, ddmm, diaSemana, porFecha } from './calendario';

const openSans = Open_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  style: ['normal', 'italic'],
  display: 'block',
});

const ICONO_FECHA = '/calendario/icono-calendario.png';

const Estrella = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 0 C55 35 65 45 100 50 C65 55 55 65 50 100 C45 65 35 55 0 50 C35 45 45 35 50 0 Z" fill="#221e1e" />
  </svg>
);

const Puntos = () => (
  <>
    <span className={styles.punto} />
    <span className={styles.punto} />
    <span className={styles.punto} />
  </>
);

const TextoAlabanza = ({ e }: { e: EntradaAlabanza }) => {
  const fecha = e.fechaTexto.trim() || ddmm(e.fecha);

  if (e.modo === 'especial') {
    return (
      <div className={styles.textoAlabanza}>
        <p><b>{fecha}</b> – <b>{e.tituloEspecial.toUpperCase()}</b></p>
        {e.lineaEspecial.trim() && <p>{e.lineaEspecial}</p>}
      </div>
    );
  }

  const sufijo = e.temaLibre ? ' (Tema libre)' : e.cita.trim() ? ` (${e.cita.trim().toUpperCase()})` : '';
  return (
    <div className={styles.textoAlabanza}>
      <p><b>{fecha}</b>{e.preside.trim() && ` (11h Preside: ${e.preside.trim()})`}</p>
      {(e.comparte.trim() || sufijo) && <p>12h Comparte: <b>{e.comparte.trim()}{sufijo}</b></p>}
      {e.tituloPasaje.trim() && <p className={styles.pasaje}>{e.tituloPasaje.trim()}</p>}
    </div>
  );
};

export default function Cartel({ calendario, ref }: { calendario: Calendario; ref?: React.Ref<HTMLDivElement> }) {
  const { anio, mes, cabeceraOracion, cabeceraAlabanza } = calendario;
  const oracion = [...calendario.oracion].sort(porFecha);
  const alabanza = [...calendario.alabanza].sort(porFecha);

  return (
    <div
      ref={ref}
      className={`${styles.cartel} ${openSans.className}`}
      style={{ backgroundImage: "url('/calendario/fondo-pergamino.jpg')" }}
    >
      <div className={styles.titulo}>
        PROGRAMA CALENDARIO {MESES[mes].toUpperCase()} {anio}
      </div>

      <div className={styles.columnas}>
        <div className={styles.izquierda}>
          <div className={styles.cabecera}>
            <img src="/calendario/icono-oracion.png" width={64} height={87} alt="" />
            <p>
              <span className={styles.cabeceraTitulo}>{cabeceraOracion.titulo}</span>{' '}
              <span className={styles.cabeceraDetalle}>{cabeceraOracion.detalle}</span>
            </p>
          </div>

          <ul className={styles.listaOracion}>
            {oracion.map(e => {
              const dia = diaSemana(e.fecha);
              return (
                <li key={e.id} className={styles.filaOracion}>
                  <img className={styles.iconoFecha} src={ICONO_FECHA} width={68} height={73} alt="" />
                  <span>
                    {ddmm(e.fecha)}: {e.nombre.trim()}
                    {dia !== JUEVES && ` (${DIAS[dia]})`}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className={styles.logoHueco}>
            <img className={styles.logo} src="/calendario/logo-esglesia-rutlla.png" width={118} height={157} alt="Església Rutlla Girona" />
          </div>
        </div>

        <div className={styles.separador} aria-hidden="true">
          <Estrella className={styles.estrellaGrande} />
          <span className={styles.linea} />
          <div className={styles.centro}>
            <Puntos />
            <Estrella className={styles.estrellaPequena} />
            <Puntos />
          </div>
          <span className={styles.linea} />
          <Estrella className={styles.estrellaGrande} />
        </div>

        <div className={styles.derecha}>
          <div className={`${styles.cabecera} ${styles.cabeceraAlabanza}`}>
            <img src="/calendario/icono-alabanza.png" width={88} height={76} alt="" />
            <p>
              <span className={styles.cabeceraTitulo}>{cabeceraAlabanza.titulo}</span>{' '}
              <span className={styles.cabeceraDetalle}>{cabeceraAlabanza.detalle}</span>
            </p>
          </div>

          <ul className={styles.listaAlabanza}>
            {alabanza.map(e => (
              <li key={e.id} className={styles.filaAlabanza}>
                <img className={styles.iconoFecha} src={ICONO_FECHA} width={68} height={73} alt="" />
                <TextoAlabanza e={e} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
