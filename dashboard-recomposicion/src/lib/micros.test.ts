// npm test
import type { FoodPortion } from 'src/types/plan';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { intakeOf, statusOf, referenceOf } from './micros.ts';

const iron: Record<string, number | undefined> = { lentejas: 2.5, pollo: 0.4, aceite: 0, batido: undefined };
const intake = (...days: FoodPortion[][]) => intakeOf('iron', days, (key) => iron[key]);

test('suma por gramos y hace la media de los días', () => {
  const result = intake([['lentejas', 200], ['pollo', 100]], [['pollo', 100]]);
  assert.equal(result.amount.toFixed(2), '2.90');
  assert.equal(result.coverage, 1);
  assert.deepEqual(result.sources.map((s) => s.key), ['lentejas', 'pollo']);
});

test('un dato que falta baja la cobertura; un cero, no', () => {
  assert.equal(intake([['lentejas', 100], ['batido', 100]]).coverage, 0.5);
  assert.equal(intake([['lentejas', 100], ['aceite', 100]]).coverage, 1);
  assert.equal(intake([]).coverage, 0);
});

test('sin datos suficientes no se habla de carencia', () => {
  const reference = { target: 11, limit: 40 };
  assert.equal(statusOf({ amount: 5, coverage: 0.7 }, reference), 'unknown');
  assert.equal(statusOf({ amount: 5, coverage: 0.95 }, reference), 'low');
  assert.equal(statusOf({ amount: 12, coverage: 0.5 }, reference), 'ok');
  assert.equal(statusOf({ amount: 41, coverage: 0.5 }, reference), 'high');
  assert.equal(statusOf({ amount: 5, coverage: 1 }, referenceOf('sugars', { sex: 'h', age: 30 })), 'none');
});

test('la sal es un máximo', () => {
  const salt = referenceOf('salt', { sex: 'h', age: 30 });
  assert.equal(statusOf({ amount: 6, coverage: 0.5 }, salt), 'high');
  assert.equal(statusOf({ amount: 3, coverage: 0.5 }, salt), 'unknown');
  assert.equal(statusOf({ amount: 3, coverage: 1 }, salt), 'ok');
});

test('cambia con el sexo y la edad', () => {
  assert.deepEqual([['h', 30], ['m', 30], ['m', 60]].map(([sex, age]) => referenceOf('iron', { sex: sex as 'h' | 'm', age: age as number }).target), [11, 16, 11]);
  assert.equal(referenceOf('calcium', { sex: 'h', age: 20 }).target, 1000);
});
