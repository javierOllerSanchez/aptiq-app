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
