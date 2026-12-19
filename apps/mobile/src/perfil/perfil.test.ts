import { createMemoryStore } from '@/data/memory-store';

import {
  AJUSTE_NOMBRE,
  errorUsuario,
  guardarPerfil,
  leerPerfil,
  limpiarNombre,
  limpiarUsuario,
} from './perfil';

test('limpia nombre y usuario', () => {
  expect(limpiarNombre('  Ana \n  García  ')).toBe('Ana García');
  expect(limpiarNombre('x'.repeat(60))).toHaveLength(40);
  expect(limpiarUsuario('@@Ana_Pérez.99')).toBe('ana_prez99');
  expect(limpiarUsuario('a'.repeat(30))).toHaveLength(20);
  expect(errorUsuario('')).toBeNull();
  expect(errorUsuario('ab')).toBe('Mínimo 3 caracteres.');
  expect(errorUsuario('abc')).toBeNull();
});

test('guarda solo lo que cambió (no sube filas iguales al sincronizar)', async () => {
  const store = createMemoryStore();
  const espia = jest.spyOn(store, 'setSetting');
  const antes = await leerPerfil(store);
  await guardarPerfil(store, antes, { ...antes, nombre: 'Ana' });
  expect(espia).toHaveBeenCalledTimes(1);
  expect(espia).toHaveBeenCalledWith(AJUSTE_NOMBRE, 'Ana');
  expect(await leerPerfil(store)).toEqual({ nombre: 'Ana', usuario: '', foto: '' });
});
