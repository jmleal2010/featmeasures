// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { fileTitle, weekStart, setsInOrder } from './print.ts';

test('cada semana lleva la fecha en que toca', () => {
  const start = '2026-11-30'; // lunes
  assert.equal(weekStart(start, 0, '2026-11-01'), '2026-11-30'); // aún no ha empezado
  assert.equal(weekStart(start, 1, '2026-12-07'), '2026-12-07');
  assert.equal(weekStart(start, 1, '2026-12-13'), '2026-12-07'); // su último día
  assert.equal(weekStart(start, 1, '2026-12-14'), '2027-01-11'); // ya pasó: la del ciclo siguiente
  assert.equal(weekStart(start, 4, '2026-12-14'), '2026-12-28');
  assert.equal(weekStart(start, 0, '2027-02-08'), '2027-02-08'); // tercer ciclo
});

test('las series van en su orden', () => {
  assert.equal(setsInOrder({ sets: 3 }), '');
  assert.equal(setsInOrder({ sets: 4, setTypes: ['warmup', 'normal', 'normal', 'drop'] }), '1 calentamiento, 2 normales, 1 dropset');
  assert.equal(setsInOrder({ sets: 2, setTypes: ['normal', 'failure'] }), '1 normal, 1 al fallo');
});

test('el nombre del archivo no lleva símbolos prohibidos', () => {
  assert.equal(fileTitle('Menú', 'Ana / "Nita"', '2026-12-30'), 'Menú de Ana Nita 2026-12-30');
});
