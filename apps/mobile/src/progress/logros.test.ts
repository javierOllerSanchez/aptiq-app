import { createMemoryStore } from '@/data/memory-store';
import { AJUSTE_HITOS } from '@/progress/hitos';

import { comprobarLogros, leerLogros } from './logros';

// Logros (2026-12-17): uno nuevo se apunta y se devuelve para celebrarlo; la primera vez, sin avalancha.

const q = { type: 'NUM.SERIE' as const, level: 2 as const, seed: 'x', answer: 0, marked: false };
const simulacro = {
  id: 'i1',
  empezado: Date.now(),
  durationMs: 1,
  finishedAt: Date.now(),
  questions: [q],
};

test('un logro nuevo se devuelve para celebrarlo y se apunta una sola vez', async () => {
  const store = createMemoryStore();
  await store.setSetting(AJUSTE_HITOS, '[]');
  await store.saveAttempt(simulacro);
  expect((await comprobarLogros(store)).map((h) => h.id)).toEqual(['primer-simulacro']);
  expect(JSON.parse((await store.getSetting(AJUSTE_HITOS))!)).toContain('primer-simulacro');
  expect(await comprobarLogros(store)).toEqual([]);
});

test('la primera vez se apuntan los que ya había, sin celebrar', async () => {
  const store = createMemoryStore();
  await store.saveAttempt(simulacro);
  expect(await comprobarLogros(store)).toEqual([]);
  expect(JSON.parse((await store.getSetting(AJUSTE_HITOS))!)).toEqual(['primer-simulacro']);
});

test('leer los logros no apunta nada', async () => {
  const store = createMemoryStore();
  await store.saveAttempt(simulacro);
  const { lista } = await leerLogros(store);
  expect(lista.find((h) => h.id === 'primer-simulacro')?.conseguido).toBe(true);
  expect(await store.getSetting(AJUSTE_HITOS)).toBeNull();
});
