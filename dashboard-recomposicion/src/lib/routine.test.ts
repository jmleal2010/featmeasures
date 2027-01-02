// npm test
import './test-alias.ts';

import type { AppState } from 'src/types/progress';
import type { Exercise, RoutineWeek } from 'src/types/routine';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { isDeload, cycleWeek, copyRoutine, weekRoutine, saveRoutine, activeRoutine, cardioThisWeek } = await import('./routine.ts');
const { workingSets } = await import('./progression.ts');

const weeks: RoutineWeek[] = [{ effort: '3 en reserva' }, { effort: '1 en reserva', sets: 1 }, { effort: '', deload: true }];
const exercise: Exercise = { id: 'e', name: 'Press banca', muscle: 'Pecho', sets: 5, reps: '8', setTypes: ['warmup', 'normal', 'normal', 'drop', 'normal'] };
const routine = { id: 'r', name: 'R', description: '', phase: null, start: '2027-01-04', weeks, sessions: [{ id: 's', name: 'S', exercises: [exercise] }] };
const state = { planStart: '2026-11-30', routines: [routine], activeRoutine: 'r', routineDays: [0], profile: { trainingDays: 1 } } as unknown as AppState;
const on = (date: string) => weekRoutine(state, date).sessions[0].exercises[0];

test('cada semana del bloque cambia las series y deja los calentamientos', () => {
  assert.equal(workingSets(on('2027-01-04')), 4);
  assert.equal(workingSets(on('2027-01-11')), 5);
  assert.equal(workingSets(on('2027-01-18')), 2);
  assert.equal(on('2027-01-18').setTypes?.[0], 'warmup');
  assert.equal(on('2027-01-18').sets, 3);
  assert.equal(workingSets(activeRoutine(state).sessions[0].exercises[0]), 4); // la de partida no se toca
});

test('la descarga es la que se marca y el bloque vuelve a empezar', () => {
  assert.deepEqual(['2027-01-10', '2027-01-18', '2027-01-25'].map((d) => cycleWeek(state, d)), [0, 2, 0]);
  assert.deepEqual(['2027-01-11', '2027-01-18'].map((d) => isDeload(state, d)), [false, true]);
});

test('sin semanas todo sigue igual, y una plantilla no lleva fecha de inicio', () => {
  const { weeks: _, start: __, ...plain } = routine;
  const saved = saveRoutine({ ...state, routines: [plain] }, plain);
  assert.deepEqual(saved.routines, [plain]);
  assert.equal(weekRoutine(saved, '2027-01-11'), saved.routines![0]);
  assert.ok(saveRoutine(saved, { ...plain, weeks }).routines![0].start);
  assert.equal(copyRoutine(routine).start, undefined);
});

test('el cardio se cuenta de lunes a domingo', () => {
  const log = (date: string) => ({ id: date, date, name: 'cinta ', minutes: 30 });
  const done = { ...state, cardio: [log('2027-01-03'), log('2027-01-04'), log('2027-01-10')] };
  assert.equal(cardioThisWeek(done, 'Cinta', '2027-01-10'), 2);
  assert.equal(cardioThisWeek(done, 'Cinta', '2027-01-03'), 1);
});
