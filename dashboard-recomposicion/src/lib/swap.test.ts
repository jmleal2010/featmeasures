// npm test
import './test-alias.ts';

import type { Meal } from 'src/types/plan';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { createDiet } = await import('./plan.ts');
const { swapsFor, mealItems } = await import('./swap.ts');

const diet = createDiet();
const find = (key: string, grams: number, other: string) => swapsFor(diet, [key, grams]).find((s) => s.key === other);

test('iguala el macro principal del grupo, redondeado como el menú', () => {
  assert.equal(find('pol', 200, 'bac')?.grams, 255); // 45 g de proteína
  assert.equal(find('arr', 80, 'pat')?.grams, 365); // 64 g de hidratos
  assert.equal(find('ban', 110, 'man')?.grams, 180); // como en el plan base
  assert.equal(find('alm', 25, 'ace')?.grams, 12); // el aceite, de gramo en gramo
  assert.equal(find('cla', 120, 'hue')?.grams, 110); // huevos enteros
});

test('solo del mismo grupo, sin cantidades absurdas y del más parecido al menos', () => {
  const swaps = swapsFor(diet, ['pol', 200]);
  assert.ok(swaps.every((s) => diet.groupOf(s.key) === 'P' && s.key !== 'pol'));
  const far = (key: string) => swaps.findIndex((s) => s.key === key);
  assert.ok(far('pvo') < far('sal') && far('ter') < far('sal'));
  assert.equal(find('pol', 200, 'qfb'), undefined); // haría falta más de medio kilo
  assert.equal(find('pol', 200, 'hue'), undefined); // seis huevos
  const zero = createDiet({ foods: { a: { name: 'a', p: 20, c: 0, f: 0, source: '', group: 'P' }, b: { name: 'b', p: 0, c: 9, f: 0, source: '', group: 'P' } } });
  assert.deepEqual([swapsFor(zero, ['a', 100]), swapsFor(zero, ['b', 100])], [[], []]);
});

test('la diferencia es lo nuevo menos lo que había', () => {
  const { diff } = find('pol', 200, 'sal')!;
  assert.ok(Math.abs(diff.p) < 1);
  assert.equal(diff.f.toFixed(1), '24.3');
});

test('al cambiar un alimento no se separa de su pareja ni hereda un nombre que no es suyo', () => {
  const items: Meal['items'] = [{ type: 'P', foods: [['pol', 200], ['ace', 15]] }, { type: 'V', foods: [['ver', 300]], label: 'espinacas' }];
  const edit = (...rows: [string, number, number?][]) => mealItems(rows.map(([key, grams, item]) => ({ key, grams, item })), items, diet.groupOf);
  assert.deepEqual(edit(['pol', 200, 0], ['ace', 15, 0], ['ver', 300, 1]), items);
  assert.deepEqual(edit(['bac', 255, 0], ['ace', 15, 0]), [{ type: 'P', foods: [['bac', 255], ['ace', 15]] }]);
  // El aceite por aguacate ya no es parte de la proteína
  assert.deepEqual(edit(['pol', 200, 0], ['agu', 100, 0]), [{ type: 'P', foods: [['pol', 200]] }, { type: 'G', foods: [['agu', 100]] }]);
  const other = createDiet({ foods: { ...diet.foods, tom: { name: 'tomate', p: 1, c: 3, f: 0, source: '', group: 'V' } } });
  assert.deepEqual(mealItems([{ key: 'tom', grams: 300, item: 1 }], items, other.groupOf), [{ type: 'V', foods: [['tom', 300]] }]);
});
