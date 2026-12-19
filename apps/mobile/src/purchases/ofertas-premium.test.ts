import { avisoFinPrueba, paseParaExamen } from './ofertas-premium';

// Fase 10 · PAY-04 y PAY-05.

test('el pase recomendado depende de lo que falta para el examen', () => {
  expect(paseParaExamen(null)).toBeNull();
  expect(paseParaExamen(20)).toEqual({ periodo: 'seis-meses', meses: 1 });
  expect(paseParaExamen(90)).toEqual({ periodo: 'seis-meses', meses: 3 });
  expect(paseParaExamen(150)).toEqual({ periodo: 'seis-meses', meses: 5 });
  expect(paseParaExamen(400)).toEqual({ periodo: 'doce-meses', meses: 14 });
});

test('el aviso de fin de prueba es un día antes y solo en la prueba', () => {
  const ahora = 1_000_000_000_000;
  const hasta = ahora + 7 * 86_400_000;
  const base = { premium: true, hasta, renueva: true, gestionUrl: null };
  expect(avisoFinPrueba({ ...base, prueba: true }, ahora)).toBe(hasta - 86_400_000);
  expect(avisoFinPrueba(base, ahora)).toBeNull();
  expect(avisoFinPrueba({ ...base, prueba: true }, hasta)).toBeNull();
});
