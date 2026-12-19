import { createMemoryStore } from '@/data/memory-store';

import {
  AJUSTE_INVITACION,
  comprobarInvitacion,
  estadoGuardado,
  guardarCodigo,
  mensajeInvitacion,
  normalizarCodigo,
} from './invitaciones';

// Fase 10 · CRE-03.

test('acepta el código escrito de varias formas', () => {
  expect(normalizarCodigo('APTIQ-7KQ2')).toBe('APTIQ-7KQ2');
  expect(normalizarCodigo(' aptiq 7kq2 ')).toBe('APTIQ-7KQ2');
  expect(normalizarCodigo('7kq2')).toBe('APTIQ-7KQ2');
});

test('rechaza lo que no puede ser un código', () => {
  expect(normalizarCodigo('')).toBeNull();
  expect(normalizarCodigo('APTIQ-7KQ')).toBeNull();
  expect(normalizarCodigo('APTIQ-7KQ22')).toBeNull();
  expect(normalizarCodigo('APTIQ-O1I0')).toBeNull(); // letras que el servidor nunca usa
});

test('el mensaje lleva el código y la web si la hay', () => {
  expect(mensajeInvitacion('APTIQ-7KQ2', 'https://aptiq.example')).toMatch(/APTIQ-7KQ2.*https:\/\/aptiq\.example$/);
  expect(mensajeInvitacion('APTIQ-7KQ2', null)).not.toMatch(/http/);
});

test('sin código guardado no pregunta al servidor', async () => {
  const store = createMemoryStore();
  const usar = jest.fn();
  expect(await comprobarInvitacion(store, usar)).toBeNull();
  expect(usar).not.toHaveBeenCalled();
});

test('pregunta mientras está pendiente y deja de hacerlo al premiarse', async () => {
  const store = createMemoryStore();
  await guardarCodigo(store, 'APTIQ-7KQ2', null);
  const usar = jest
    .fn()
    .mockResolvedValueOnce({ ok: true, estado: 'pendiente' })
    .mockResolvedValueOnce({ ok: true, estado: 'premiada' });

  expect(await comprobarInvitacion(store, usar)).toBe('pendiente');
  expect(await comprobarInvitacion(store, usar)).toBe('premiada');
  expect(await comprobarInvitacion(store, usar)).toBe('premiada');
  expect(usar).toHaveBeenCalledTimes(2);
  expect(usar).toHaveBeenCalledWith('APTIQ-7KQ2');
});

test('sin red se queda como estaba', async () => {
  const store = createMemoryStore();
  await guardarCodigo(store, 'APTIQ-7KQ2', 'pendiente');
  expect(await comprobarInvitacion(store, async () => ({ ok: false }))).toBe('pendiente');
  expect(await estadoGuardado(store)).toBe('pendiente');
});

test('un código nuevo olvida el estado del anterior', async () => {
  const store = createMemoryStore();
  await guardarCodigo(store, 'APTIQ-AAAA', 'pendiente');
  await guardarCodigo(store, 'APTIQ-BBBB', null);
  expect(await store.getSetting(AJUSTE_INVITACION)).toBe('APTIQ-BBBB');
  expect(await estadoGuardado(store)).toBeNull();
});
