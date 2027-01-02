// npm test
import './test-alias.ts';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { aisleOf, fileTitle, mealTitle, weekStart, byAllergen, setsInOrder, labelledAmounts } = await import('./print.ts');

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

test('las comidas se llaman por su hora, salvo que el profesional les ponga nombre', () => {
  assert.equal(mealTitle('22:00', 'Comida o cena con fruta'), 'Cena');
  assert.equal(mealTitle('13:00', 'Comida o cena'), 'Comida');
  assert.equal(mealTitle('07:30', 'Desayuno con fruta'), 'Desayuno');
  assert.equal(mealTitle('Extra 1', 'Dos veces al día'), 'Snack 1');
  assert.equal(mealTitle('17:30', 'Antes de entrenar'), 'Antes de entrenar');
});

test('la compra va por secciones y dice qué verdura es', () => {
  assert.equal(aisleOf('P', ['milk']), 'Lácteos');
  assert.equal(aisleOf('P', ['fish']), 'Carne, pescado y huevos');
  const veg = (label?: string) => ({ block: 'B3', time: '13:00', items: [{ type: 'V' as const, foods: [['ver', 300]] as [string, number][], label }] });
  const list = labelledAmounts([veg('coliflor'), veg('brócoli'), veg('coliflor'), veg()], { ver: { name: 'verdura' } });
  assert.deepEqual(list.get('ver'), [['brócoli', '300 g'], ['coliflor', '600 g'], ['verdura sin especificar', '300 g']]);
});

test('al agrupar por alérgeno no se pierde ningún alimento', () => {
  const { contains, traces } = byAllergen([
    { name: 'yogur', contains: ['milk'], traces: ['nuts'] },
    { name: 'pan con queso', contains: ['gluten', 'milk'], traces: [] },
  ]);
  assert.deepEqual(contains, [{ allergen: 'milk', names: ['yogur', 'pan con queso'] }, { allergen: 'gluten', names: ['pan con queso'] }]);
  assert.deepEqual(traces, [{ allergen: 'nuts', names: ['yogur'] }]);
});
