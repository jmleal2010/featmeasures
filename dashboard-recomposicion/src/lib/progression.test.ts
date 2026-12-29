// npm test
import type { SetType, LoggedSet, Progression } from 'src/types/routine';

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { nextLoad, parseReps, oneRepMax, workingSets, DEFAULT_PROGRESSION } from './progression.ts';

const set = (weight: number | undefined, reps: number, more: Partial<LoggedSet> = {}): LoggedSet => ({ type: 'normal', weight, reps, ...more });
const next = (reps: string, sets: LoggedSet[], change: Partial<Progression> = {}, planned = sets.filter((s) => s.type !== 'warmup').length) =>
  nextLoad({ reps }, { exerciseId: 'a', name: 'Press banca', planned, sets }, { ...DEFAULT_PROGRESSION, ...change });
const four = (weight: number | undefined, reps: number, more?: Partial<LoggedSet>) => Array.from({ length: 4 }, () => set(weight, reps, more));

test('repeticiones', () => {
  assert.deepEqual(parseReps('8-12'), { min: 8, max: 12 });
  assert.deepEqual(parseReps('8 – 12 reps'), { min: 8, max: 12 });
  assert.deepEqual(parseReps('10'), { min: 10, max: 10 });
  assert.equal(parseReps('30 s'), null);
  assert.equal(parseReps('al fallo'), null);
});

test('doble progresión', () => {
  assert.equal(next('5-8', four(80, 8)).weight, 82.5);
  assert.equal(next('5-8', [...four(80, 8).slice(1), set(80, 7)]).weight, 80);
  assert.equal(next('5-8', four(80, 8).slice(1), {}, 4).weight, 80, 'le faltó una serie');
  assert.equal(next('5-8', [set(80, 8), set(75, 8)]).weight, 80, 'bajó el peso en una serie');
});

test('lineal', () => {
  assert.equal(next('5-8', four(80, 5), { method: 'linear' }).weight, 82.5);
  assert.equal(next('5-8', four(80, 4), { method: 'linear' }).weight, 80);
});

test('% del 1RM', () => {
  assert.equal(oneRepMax({ weight: 100, reps: 1 }), 100);
  assert.equal(next('5-8', four(80, 8), { method: 'percent', percent: 75 }).weight, 75);
  assert.equal(next('12-20', four(10, 20), { method: 'percent' }).weight, 10, 'demasiadas repeticiones para estimar');
});

test('RIR', () => {
  const rir = (value: number, reps = 8) => next('5-8', four(80, reps, { rir: value }), { method: 'rir', rir: 2 }).weight;
  assert.deepEqual([rir(4), rir(3), rir(2), rir(1)], [85, 82.5, 80, 77.5]);
  assert.equal(rir(4, 4), 80, 'no sube si no llega al mínimo');
  assert.equal(next('5-8', four(80, 8), { method: 'rir' }).weight, 80, 'sin RIR apuntado');
});

test('tipos de serie', () => {
  const types: SetType[] = ['warmup', 'normal', 'normal', 'drop'];
  assert.equal(workingSets({ sets: 4, setTypes: types }), 3);
  assert.equal(workingSets({ sets: 4 }), 4);
  assert.equal(next('5-8', [set(40, 5, { type: 'warmup' }), set(80, 8), set(80, 8, { type: 'drop', extraReps: 9 })]).weight, 82.5);
  // Las repeticiones de después de bajar el peso no completan la serie
  assert.equal(next('5-8', [set(80, 8), set(80, 6, { type: 'drop', extraReps: 9 })]).weight, 80);
  // El dropset llega al fallo a propósito: no baja la media de RIR
  assert.equal(next('5-8', [set(80, 8, { rir: 3 }), set(80, 8, { type: 'drop', rir: 0 })], { method: 'rir' }).weight, 82.5);
});

test('sin peso y sin repeticiones comparables', () => {
  assert.deepEqual([next('8-12', four(undefined, 9)).weight, next('8-12', four(undefined, 9)).reps], [null, 10]);
  assert.equal(next('8-12', four(undefined, 12)).reps, 12);
  assert.equal(next('30 s', four(20, 30)).weight, 20);
});
