import { mondayOf } from '../progress/history';
import { addDays } from '../review/spaced';
import { type TypeCode, typeCodes } from '../taxonomy';
import type { Level } from '../types';

/**
 * Nivel más alto del plan gratuito: todos los tipos, hasta este nivel (decisión del propietario,
 * 2026-12-19; antes, tres tipos básicos). Los simulacros no se limitan: son el formato oficial.
 */
export const NIVEL_GRATIS: Level = 2;

export interface PlanInput {
  premium: boolean;
  /** Día local «AAAA-MM-DD». */
  hoy: string;
  /** Ya se hizo la Sesión de hoy. */
  sesionHoyHecha: boolean;
  /** Sesión de hoy extra ganada con un anuncio y aún sin usar (ADS-01). */
  sesionExtra?: boolean;
  /** Días en que se empezó un simulacro. */
  diasSimulacro: readonly string[];
}

export interface Allowance {
  sesionHoy: boolean;
  simulacro: boolean;
  /** Lunes en que vuelve el simulacro gratuito; null si ya está disponible. */
  proximoSimulacro: string | null;
  tipos: readonly TypeCode[];
  /** Nivel más alto de las preguntas de práctica y de la Sesión de hoy. */
  nivelMax: Level;
}

/** Qué puede hacer el usuario hoy (tabla «Monetización»): gratis 1 Sesión de hoy al día y 1 simulacro por semana. */
export function allowance({
  premium,
  hoy,
  sesionHoyHecha,
  sesionExtra = false,
  diasSimulacro,
}: PlanInput): Allowance {
  if (premium)
    return {
      sesionHoy: true,
      simulacro: true,
      proximoSimulacro: null,
      tipos: typeCodes,
      nivelMax: 5,
    };
  const lunes = mondayOf(hoy);
  const simulacro = !diasSimulacro.some((d) => mondayOf(d) === lunes);
  return {
    sesionHoy: !sesionHoyHecha || sesionExtra,
    simulacro,
    proximoSimulacro: simulacro ? null : addDays(lunes, 7),
    tipos: typeCodes,
    nivelMax: NIVEL_GRATIS,
  };
}

/** Recompensas por anuncio al día (decisión del propietario, 2026-11-26). */
export const ANUNCIOS_DIA = 3;
const HORA = 3_600_000;

/** Recompensa ya conseguida con un anuncio: día local y momento en milisegundos. */
export interface RecompensaAnuncio {
  dia: string;
  en: number;
}

export interface AnuncioInput {
  premium: boolean;
  /** Día local «AAAA-MM-DD». */
  hoy: string;
  /** Momento actual en milisegundos (lo pasa la app: el motor no lee el reloj). */
  ahora: number;
  recompensas: readonly RecompensaAnuncio[];
}

export interface Anuncio {
  disponible: boolean;
  quedanHoy: number;
  /** Momento en que vuelve a haber anuncio si se espera la hora; null si ya hay o si se acabó el día. */
  desde: number | null;
}

/** Anuncio con recompensa (ADS-01): solo gratis, como mucho uno por hora y 3 recompensas al día. */
export function anuncio({ premium, hoy, ahora, recompensas }: AnuncioInput): Anuncio {
  if (premium) return { disponible: false, quedanHoy: 0, desde: null };
  const quedanHoy = Math.max(0, ANUNCIOS_DIA - recompensas.filter((r) => r.dia === hoy).length);
  const ultimo = Math.max(-Infinity, ...recompensas.map((r) => r.en));
  const desde = quedanHoy > 0 && ahora < ultimo + HORA ? ultimo + HORA : null;
  return { disponible: quedanHoy > 0 && desde === null, quedanHoy, desde };
}
