// npm test
import type { Exercise } from 'src/types/routine';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { imageOf, mediaOf, searchNames, supersetTags, cleanSupersets, toggleSuperset } from './exercises.ts';

const list = (...ids: string[]): Exercise[] => ids.map((id) => ({ id, name: id, muscle: '', sets: 3, reps: '8' }));
const tags = (exercises: Exercise[]) => exercises.map((e) => supersetTags(exercises).get(e.id)?.tag ?? '-').join(' ');

test('todos los ejercicios del panel tienen ilustración', () => {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
  const names = [
    ...JSON.parse(read('../data/plan.json')).routine.flatMap((s: { exercises: { name: string }[] }) => s.exercises.map((e) => e.name)),
    ...[...read('./routine.ts').matchAll(/\['([^']+)', '[^']+', \d, '/g)].map((m) => m[1]),
  ];
  assert.ok(names.length > 60);
  names.forEach((name) => {
    const media = mediaOf({ name });
    assert.ok(media, name);
    ([1, 2] as const).forEach((pose) => assert.ok(existsSync(new URL(`../../public${imageOf(media, pose)}`, import.meta.url)), `${name}: ${media}`));
  });
});

test('la imagen elegida manda sobre la del nombre', () => {
  assert.equal(mediaOf({ name: ' Press Banca ' }), 'bench-press');
  assert.equal(mediaOf({ name: 'Press banca', media: 'dips' }), 'dips');
  assert.equal(mediaOf({ name: 'Uno inventado' }), undefined);
});

test('busca por palabras y sin tildes', () => {
  assert.deepEqual(searchNames(['Press de Banca con Barra', 'Jalón al Pecho'], 'banca press'), ['Press de Banca con Barra']);
  assert.deepEqual(searchNames(['Press de Banca con Barra', 'Jalón al Pecho'], 'jalon'), ['Jalón al Pecho']);
});

test('superseries', () => {
  const pair = toggleSuperset(list('a', 'b', 'c', 'd'), 1, 'x');
  assert.equal(tags(pair), 'A1 A2 - -');
  const three = toggleSuperset(pair, 2, 'y');
  assert.equal(tags(three), 'A1 A2 A3 -');
  assert.equal(supersetTags(three).get('a')?.name, 'Circuito');
  // Separar por el medio deja junto lo que sigue
  const four = toggleSuperset(three, 3, 'z');
  assert.equal(tags(toggleSuperset(four, 2, 'w')), 'A1 A2 B1 B2');
  // Unir dos parejas hace un solo grupo
  assert.equal(tags(toggleSuperset(toggleSuperset(four, 2, 'w'), 2, 'v')), 'A1 A2 A3 A4');
  // Al mover uno en medio se separan, y al guardar no queda rastro
  const [a, b, c, d] = pair;
  assert.equal(tags(cleanSupersets([a, c, b, d])), '- - - -');
  assert.ok(cleanSupersets([a, c, b, d]).every((e) => e.superset === undefined));
  // Partido en dos parejas, cada una lleva su id
  assert.equal(new Set(cleanSupersets([four[0], four[1], { ...c, id: 'e', superset: undefined }, four[2], four[3]]).map((e) => e.superset)).size, 3);
  assert.deepEqual(toggleSuperset(pair, 0, 'n'), pair);
});
