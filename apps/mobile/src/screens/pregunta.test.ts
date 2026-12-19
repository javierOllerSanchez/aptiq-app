import { registry } from '@aptiq/engine';

import { datosDe } from './datos-pregunta';
import { partirDatos } from './pregunta';

test('parte la lista de palabras del enunciado y deja en paz lo demás', () => {
  expect(partirDatos('¿Qué palabra va primera en orden alfabético? TABLA, GUANTE, ÑANDÚ')).toEqual({
    pregunta: '¿Qué palabra va primera en orden alfabético?',
    datos: ['TABLA', 'GUANTE', 'ÑANDÚ'],
  });
  expect(partirDatos('¿Qué número continúa la serie? 2, 4, ?')).toBeNull();
  expect(partirDatos('¿Cuál es sinónimo de «rápido»?')).toBeNull();
  expect(partirDatos('¿Qué falta? Hay que leer el texto.')).toBeNull();
});

test('comparar, códigos y cálculo directo sacan sus datos de la frase; los problemas no', () => {
  const g = (t: 'DAT.COMPARA' | 'COD.CRIPTO' | 'NUM.CALC', l: 1 | 3) =>
    registry[t].generator.generate('m' + l, l, 4);
  expect(datosDe(g('DAT.COMPARA', 1))?.pregunta).toBe(
    '¿Cuántas filas tienen exactamente los mismos datos en las dos columnas?',
  );
  expect(datosDe(g('COD.CRIPTO', 1))).not.toBeNull();
  expect(datosDe(g('NUM.CALC', 1))?.pregunta).toBe('¿Cuál es el resultado?');
  expect(datosDe(g('NUM.CALC', 3))).toBeNull(); // «Si 3 cajas…»: la frase es el dato
});
