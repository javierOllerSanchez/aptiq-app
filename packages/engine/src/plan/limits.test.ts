import fc from 'fast-check';
import { expect, test } from 'vitest';

import { addDays } from '../review/spaced';
import { typeCodes } from '../taxonomy';
import { allowance, anuncio, ANUNCIOS_DIA, NIVEL_GRATIS } from './limits';

// Fase 7 · T1 (PAY-01, tabla «Monetización»): qué permite el plan gratuito.

const base = { premium: false, hoy: '2026-11-18', sesionHoyHecha: false, diasSimulacro: [] };

test('gratis: todos los tipos hasta el nivel 2, 1 Sesión de hoy al día y 1 simulacro a la semana', () => {
  expect(NIVEL_GRATIS).toBe(2);
  const a = allowance(base);
  expect(a).toEqual({
    sesionHoy: true,
    simulacro: true,
    proximoSimulacro: null,
    tipos: typeCodes,
    nivelMax: 2,
  });
});

test('gratis: la Sesión de hoy vuelve al día siguiente', () => {
  expect(allowance({ ...base, sesionHoyHecha: true }).sesionHoy).toBe(false);
  expect(allowance({ ...base, sesionHoyHecha: false }).sesionHoy).toBe(true);
});

test('gratis: el simulacro vuelve el lunes siguiente (semana de lunes a domingo)', () => {
  const a = allowance({ ...base, diasSimulacro: ['2026-11-16'] }); // lunes de la misma semana
  expect(a.simulacro).toBe(false);
  expect(a.proximoSimulacro).toBe('2026-11-23');
  expect(allowance({ ...base, diasSimulacro: ['2026-11-15'] }).simulacro).toBe(true); // domingo anterior
  expect(allowance({ ...base, hoy: '2026-11-23', diasSimulacro: ['2026-11-22'] }).simulacro).toBe(
    true,
  ); // ya es el lunes siguiente
});

test('Premium: todo abierto, sin límites', () => {
  const a = allowance({
    ...base,
    premium: true,
    sesionHoyHecha: true,
    diasSimulacro: ['2026-11-18'],
  });
  expect(a).toEqual({
    sesionHoy: true,
    simulacro: true,
    proximoSimulacro: null,
    tipos: typeCodes,
    nivelMax: 5,
  });
});

test('propiedad: con un simulacro hecho, el próximo es siempre un lunes de 1 a 7 días después', () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 3000 }), fc.integer({ min: 0, max: 6 }), (n, k) => {
      const hoy = addDays('2020-01-06', n); // 2020-01-06 fue lunes
      const lunes = addDays('2020-01-06', n - (n % 7));
      const a = allowance({ ...base, hoy, diasSimulacro: [addDays(lunes, Math.min(k, n % 7))] });
      expect(a.simulacro).toBe(false);
      expect(a.proximoSimulacro).toBe(addDays(lunes, 7));
    }),
  );
});

// Fase 10 · F4 (ADS-01): anuncios con recompensa, como mucho uno por hora y 3 recompensas al día.

const H = 3_600_000;
const t0 = Date.UTC(2026, 11, 17, 10); // instante fijo: nada de Date.now en el motor

test('anuncio: libre sin recompensas; nunca con Premium', () => {
  expect(anuncio({ premium: false, hoy: '2026-12-17', ahora: t0, recompensas: [] })).toEqual({
    disponible: true,
    quedanHoy: ANUNCIOS_DIA,
    desde: null,
  });
  expect(anuncio({ premium: true, hoy: '2026-12-17', ahora: t0, recompensas: [] })).toEqual({
    disponible: false,
    quedanHoy: 0,
    desde: null,
  });
});

test('anuncio: la hora de espera cruza la medianoche', () => {
  // Recompensa de ayer: el cupo vuelve a 3, pero sigue faltando una hora.
  const recompensas = [{ dia: '2026-12-16', en: t0 }];
  const a = anuncio({ premium: false, hoy: '2026-12-17', ahora: t0 + H / 2, recompensas });
  expect(a).toEqual({ disponible: false, quedanHoy: ANUNCIOS_DIA, desde: t0 + H });
});

test('anuncio: sin cupo no se anuncia hora de espera', () => {
  const recompensas = [0, 1, 2].map((i) => ({ dia: '2026-12-17', en: t0 + i * H }));
  const a = anuncio({ premium: false, hoy: '2026-12-17', ahora: t0 + 2 * H + 1, recompensas });
  expect(a).toEqual({ disponible: false, quedanHoy: 0, desde: null });
});

test('anuncio: uno por hora', () => {
  const recompensas = [{ dia: '2026-12-17', en: t0 }];
  const a = anuncio({ premium: false, hoy: '2026-12-17', ahora: t0 + H - 1, recompensas });
  expect(a).toEqual({ disponible: false, quedanHoy: 2, desde: t0 + H });
  expect(
    anuncio({ premium: false, hoy: '2026-12-17', ahora: t0 + H, recompensas }).disponible,
  ).toBe(true);
});

test('anuncio: 3 recompensas al día y vuelve al día siguiente', () => {
  const recompensas = [0, 1, 2].map((i) => ({ dia: '2026-12-17', en: t0 + i * H }));
  const a = anuncio({ premium: false, hoy: '2026-12-17', ahora: t0 + 5 * H, recompensas });
  expect(a).toEqual({ disponible: false, quedanHoy: 0, desde: null });
  const manana = anuncio({ premium: false, hoy: '2026-12-18', ahora: t0 + 5 * H, recompensas });
  expect(manana).toEqual({ disponible: true, quedanHoy: ANUNCIOS_DIA, desde: null });
});

test('anuncio: nunca más de 3 al día ni dos en menos de una hora (propiedad)', () => {
  fc.assert(
    fc.property(fc.array(fc.integer({ min: 0, max: 24 * 60 }), { maxLength: 40 }), (minutos) => {
      const recompensas: { dia: string; en: number }[] = [];
      for (const m of [...minutos].sort((x, y) => x - y)) {
        const ahora = t0 + m * 60_000;
        if (anuncio({ premium: false, hoy: '2026-12-17', ahora, recompensas }).disponible)
          recompensas.push({ dia: '2026-12-17', en: ahora });
      }
      expect(recompensas.length).toBeLessThanOrEqual(ANUNCIOS_DIA);
      for (let i = 1; i < recompensas.length; i++)
        expect(recompensas[i]!.en - recompensas[i - 1]!.en).toBeGreaterThanOrEqual(H);
    }),
  );
});

test('gratis: una Sesión extra ganada con un anuncio abre otra Sesión de hoy', () => {
  expect(allowance({ ...base, sesionHoyHecha: true, sesionExtra: true }).sesionHoy).toBe(true);
  expect(allowance({ ...base, sesionHoyHecha: true, sesionExtra: false }).sesionHoy).toBe(false);
});
