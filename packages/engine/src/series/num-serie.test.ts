import fc from 'fast-check';
import { expect, test } from 'vitest';

import { generatorSuite } from '../../test/suite';
import { levels, type Level, type OptionCount } from '../types';

import { numSerie } from './num-serie';
import { numSerieSolver, predictNext } from './num-serie.solver';

generatorSuite(numSerie, numSerieSolver);

test('el solucionador resuelve el ejemplo de la skill: 3, 7, 15, 31 → 63', () => {
  expect(predictNext([3, 7, 15, 31, 63])).toContain(127);
  expect(predictNext([3, 7, 15, 31, 63])).not.toContain(95);
});

test.each([
  [[2, 5, 8, 11, 14], 17],
  [[3, 6, 12, 24, 48], 96],
  [[1, 2, 4, 7, 11, 16], 22],
  [[2, 3, 5, 8, 13, 21], 34],
  [[1, 10, 3, 12, 5, 14, 7], 16],
  [[2, 5, 10, 13, 26, 29], 58],
])('el solucionador reconoce %j → %i', (terms, next) => {
  expect(predictNext(terms)).toContain(next);
});

test('detecta la ambigüedad: una subserie «6, 12, 24» admite × 2 (48) y diferencias +6 (42)', () => {
  // Caso del revisor de contenido (semilla x1, nivel 5, versión 1).
  const p = predictNext([18, 6, 24, 12, 30, 24, 36]);
  expect(p).toContain(48);
  expect(p).toContain(42);
});

test('con 4 términos en la subserie que multiplica, la lectura es única', () => {
  const p = predictNext([18, 6, 24, 12, 30, 24, 36, 48, 42]);
  expect(p).toEqual(new Set([96]));
});

test('operaciones alternas: tras + a toca × b', () => {
  // 2 +3 5 ×2 10 +3 13 ×2 26 +3 29 → × 2 = 58
  expect(predictNext([2, 5, 10, 13, 26, 29])).toContain(58);
});

test('cada pregunta de nivel 1 es una suma constante pequeña', () => {
  const item = numSerie.generate('x', 1, 4);
  const t = item.stem.terms;
  const d = t[1]! - t[0]!;
  expect(d).toBeGreaterThanOrEqual(2);
  expect(d).toBeLessThanOrEqual(9);
});

const diffs = (t: number[]) => t.slice(1).map((x, j) => x - t[j]!);

// Caso del emulador (v3, semilla r13, nivel 3): «3, 3, 3, 3, 3» con «× 2 − 3».
test('ninguna serie repite un término seguido ni es constante (punto fijo de × a + b)', () => {
  fc.assert(
    fc.property(
      fc.string(),
      fc.constantFrom(...levels),
      fc.constantFrom(3, 4),
      (seed, level, oc) => {
        const item = numSerie.generate(seed, level as Level, oc as OptionCount);
        const all = [...item.stem.terms, Number(item.options[item.answerIndex])];
        expect(diffs(all), `${seed}, nivel ${level}: ${all.join(', ')}`).not.toContain(0);
      },
    ),
    { numRuns: 5_000 },
  );
});

test('en «× a + b», «Observa» cita las diferencias reales y estas crecen de verdad', () => {
  fc.assert(
    fc.property(fc.string(), fc.constantFrom(3, 4), (seed, oc) => {
      const item = numSerie.generate(seed, 3, oc as OptionCount);
      if (item.meta.family !== 'multiplicaYSuma') return;
      const d = diffs(item.stem.terms);
      expect(item.explanation.observe).toContain(`(${d.join(', ')})`);
      d.slice(1).forEach((x, j) =>
        expect(Math.abs(x), item.stem.text).toBeGreaterThan(Math.abs(d[j]!)),
      );
    }),
    { numRuns: 5_000 },
  );
});

test('los niveles 4 y 5 nunca son, en realidad, una suma constante (nivel 1)', () => {
  for (const level of [4, 5] as const)
    for (let i = 0; i < 1_000; i++) {
      const t = numSerie.generate(`n${i}`, level, 4).stem.terms;
      const d = t.slice(1).map((x, j) => x - t[j]!);
      expect(new Set(d).size, `semilla n${i}, nivel ${level}: ${t.join(', ')}`).toBeGreaterThan(1);
    }
});

// Revisión de contenido del cierre de la fase 10: escalera de dificultad y variedad del nivel 5.
const triple = (t: number[]) => diffs(diffs(diffs(t)));
const constante = (xs: number[]) => xs.length > 0 && new Set(xs).size === 1;

test('las terceras diferencias (tres capas) son de nivel 5, nunca de nivel 4', () => {
  let enNivel5 = 0;
  for (let i = 0; i < 1_000; i++) {
    const t4 = numSerie.generate(`c${i}`, 4, 4).stem.terms;
    expect(constante(triple(t4)), `semilla c${i}, nivel 4: ${t4.join(', ')}`).toBe(false);
    const t5 = numSerie.generate(`c${i}`, 5, 4).stem.terms;
    if (constante(triple(t5)) && !constante(diffs(diffs(t5)))) enNivel5++;
  }
  expect(enNivel5).toBeGreaterThan(0);
});

test('el nivel 5 varía tanto como el 4: más de 1.800 enunciados distintos en 3.000 semillas', () => {
  for (const level of [4, 5] as const) {
    const vistos = new Set<string>();
    for (let i = 0; i < 3_000; i++) vistos.add(numSerie.generate(`v${i}`, level, 4).stem.text);
    expect(vistos.size, `nivel ${level}`).toBeGreaterThan(1_800);
  }
});

test('el nivel 4 no hace cuentas más grandes que el 5: respuestas de como mucho 4 cifras pequeñas', () => {
  for (let i = 0; i < 3_000; i++) {
    const item = numSerie.generate(`g${i}`, 4, 4);
    expect(Number(item.options[item.answerIndex]), `semilla g${i}`).toBeLessThanOrEqual(1_100);
  }
});

test('ni la suma de los dos anteriores ni las terceras diferencias delatan la respuesta por su posición', () => {
  for (const family of ['fibonacci', 'diferenciasDeTercerOrden']) {
    let total = 0;
    let menor = 0;
    let enMedio = 0;
    for (let i = 0; total < 1_000; i++) {
      const item = numSerie.generate(`p${i}`, 5, 4);
      if (item.meta.family !== family) continue;
      total++;
      const ops = item.options.map(Number);
      const r = ops[item.answerIndex]!;
      if (r === Math.min(...ops)) menor++;
      if (ops.includes(r - 1) && ops.includes(r + 1)) enMedio++;
    }
    // Al azar, la correcta es la más baja una vez de cada cuatro.
    expect(menor / total, `${family}: correcta más baja`).toBeGreaterThan(0.15);
    expect(enMedio / total, `${family}: correcta entre dos vecinas`).toBeLessThan(0.08);
  }
});

test('nivel 3, «× a + b»: salen × 2 y × 3, respuestas de como mucho 1.000 y la correcta no es el punto medio', () => {
  const multiplica = new Set<string>();
  let total = 0;
  let enMedio = 0;
  for (let i = 0; i < 4_000; i++) {
    for (const n of [3, 4] as const) {
      const item = numSerie.generate(`t${i}`, 3, n);
      const ops = item.options.map(Number);
      expect(Math.max(...ops), `semilla t${i}`).toBeLessThanOrEqual(1_100);
      if (item.meta.family !== 'multiplicaYSuma') continue;
      expect(ops[item.answerIndex]!, `semilla t${i}`).toBeLessThanOrEqual(1_000);
      multiplica.add(item.explanation.rule.split(' ')[6]!);
      total++;
      const r = ops[item.answerIndex]!;
      if (ops.some((x) => x !== r && ops.includes(2 * r - x))) enMedio++;
    }
  }
  expect([...multiplica].sort()).toEqual(['2', '3']);
  expect(enMedio / total).toBeLessThan(0.15);
});

test('nivel 3: ninguna familia delata la correcta por su posición y ninguna serie se repite mucho', () => {
  const veces = new Map<string, number>();
  for (const family of ['multiplicaYSuma', 'diferenciasCrecientes']) {
    let total = 0;
    let menor = 0;
    let enMedio = 0;
    let enExtremo = 0;
    for (let i = 0; total < 1_000; i++) {
      const item = numSerie.generate(`w${i}`, 3, 4);
      if (item.meta.family !== family) continue;
      total++;
      veces.set(item.stem.text, (veces.get(item.stem.text) ?? 0) + 1);
      const ops = item.options.map(Number);
      const r = ops[item.answerIndex]!;
      if (r === Math.min(...ops)) menor++;
      if (ops.some((x) => x !== r && ops.includes(2 * r - x))) enMedio++;
      // Extremo de tres opciones a la misma distancia (r, r − d, r − 2d o al revés).
      if (ops.some((x) => x !== r && ops.includes(2 * x - r))) enExtremo++;
    }
    expect(
      enExtremo / total,
      `${family}: correcta en el extremo de tres equidistantes`,
    ).toBeLessThan(0.2);
    expect(menor / total, `${family}: correcta más baja`).toBeGreaterThan(0.15);
    expect(enMedio / total, `${family}: correcta en el punto medio`).toBeLessThan(0.15);
  }
  // Ninguna serie en más del 2 % de 2.000 preguntas del nivel 3 (antes, casi el 5 %). Las series
  // «× 2» pequeñas salen algo más porque admiten más repartos de opciones.
  expect(Math.max(...veces.values())).toBeLessThanOrEqual(40);
});

test('nivel 3: más enunciados distintos que en la v5 (1.292 de 3.000) sin números más grandes que en la v5', () => {
  const vistos = new Set<string>();
  const respuestas: number[] = [];
  for (let i = 0; i < 3_000; i++) {
    const item = numSerie.generate(`u${i}`, 3, 4);
    vistos.add(item.stem.text);
    respuestas.push(Number(item.options[item.answerIndex]));
  }
  respuestas.sort((a, b) => a - b);
  // Tope real sin agrandar números: «× a + b» apenas tiene combinaciones (crece deprisa).
  expect(vistos.size).toBeGreaterThan(1_400);
  // Mediana de la v5: 157.
  expect(respuestas[1_500]!).toBeLessThanOrEqual(170);
});
