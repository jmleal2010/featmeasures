// npm test
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

import { searchCiqual } from './ciqual.ts';

const { foods } = JSON.parse(readFileSync(new URL('../data/ciqual.json', import.meta.url), 'utf8'));
const table = foods.map(([code, name]: [number, string]) => ({ code, name, extra: {} }));
const first = (text: string) => searchCiqual(table, text)[0]?.name ?? '';

test('busca en español, con plurales y acentos', () => {
  const cases: [string, RegExp][] = [
    ['lentejas cocidas', /^Lentil, boiled/], ['Pechuga de pollo', /^Chicken, breast, without skin, raw/], ['garbanzos', /^Chick pea/],
    ['aceite de oliva', /^Olive oil/], ['judías verdes', /^French bean/], ['salmón', /^Salmon/], ['queso fresco', /cheese/i], ['fresas', /^Strawberry/],
  ];
  cases.forEach(([text, expected]) => assert.match(first(text), expected, text));
});

test('«huevo» no trae berenjena', () => {
  assert.ok(!searchCiqual(table, 'huevo').some((f) => f.name.includes('Eggplant')));
});

test('también en inglés y a medias', () => {
  assert.match(first('lenti'), /^Lentil/);
  assert.equal(searchCiqual(table, '  ').length, 0);
});
