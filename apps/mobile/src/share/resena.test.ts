import { debePedirResena } from './resena';

// Fase 10 · CRE-02.

const DIA = 86_400_000;
const ahora = 1_000_000_000_000;

test('nunca en la primera semana de uso', () => {
  expect(debePedirResena({ ahora, primerUso: ahora - 3 * DIA, ultima: null })).toBe(false);
  expect(debePedirResena({ ahora, primerUso: null, ultima: null })).toBe(false);
});

test('a partir de la primera semana, como mucho cada 60 días', () => {
  expect(debePedirResena({ ahora, primerUso: ahora - 8 * DIA, ultima: null })).toBe(true);
  expect(debePedirResena({ ahora, primerUso: ahora - 90 * DIA, ultima: ahora - 30 * DIA })).toBe(
    false,
  );
  expect(debePedirResena({ ahora, primerUso: ahora - 90 * DIA, ultima: ahora - 61 * DIA })).toBe(
    true,
  );
});
