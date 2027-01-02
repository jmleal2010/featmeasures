// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { foldSum, extraText, nearMeasurement } from './extra-measures.ts';

const folds = { triceps: 10, subscapular: 12, supraspinal: 9.5, abdominal: 20, thighFold: 15, calf: 8 };

test('los pliegues solo se suman si están los seis', () => {
  assert.equal(foldSum(folds), 74.5);
  assert.equal(foldSum({ ...folds, calf: undefined }), null);
  assert.equal(foldSum(undefined), null);
});

test('el texto lleva solo lo medido', () => {
  assert.equal(extraText(undefined), '');
  assert.equal(extraText({ arm: 36.5, calf: 8 }), 'Brazo 36,5 cm · Pliegue de la pierna 8,0 mm');
  assert.match(extraText(folds), /Suma de pliegues 74,5 mm$/);
});

test('una foto solo se une a una medición cercana', () => {
  const list = [{ date: '2026-12-01' }, { date: '2026-12-16' }];
  assert.equal(nearMeasurement(list, '2026-12-07')?.date, '2026-12-01');
  assert.equal(nearMeasurement(list, '2026-12-10')?.date, '2026-12-16');
  assert.equal(nearMeasurement(list, '2026-12-23')?.date, '2026-12-16');
  assert.equal(nearMeasurement(list, '2026-12-24'), null);
});
