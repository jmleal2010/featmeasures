import type { Phase, AppState } from 'src/types/progress';
import type { Routine, Exercise, RoutineSession } from 'src/types/routine';

import { daysBetween } from './format';
import { workingSets } from './progression';
import { PLAN, trainsOn, trainingDaysOf, routineDaysFor } from './plan';

const newId = () => crypto.randomUUID();

export const MAX_SESSIONS = 7;
export const MAX_REST = 600; // segundos
export const BASE_TEMPLATE_ID = 'base';

// ----------------------------------------------------------------------
// Plantillas con las que empieza el panel

const baseSession = (index: number): RoutineSession => ({
  id: `base-${index}`,
  name: PLAN.routine[index].name,
  exercises: PLAN.routine[index].exercises.map((e, i) => ({ ...e, id: `base-${index}-${i}` })),
});

type Row = [name: string, muscle: string, sets: number, reps: string];
const example = (id: string, name: string, phase: Phase, description: string, sessions: [string, Row[]][]): Routine => ({
  id,
  name,
  phase,
  description,
  sessions: sessions.map(([title, rows], s) => ({
    id: `${id}-${s}`,
    name: title,
    exercises: rows.map(([exercise, muscle, sets, reps], i) => ({ id: `${id}-${s}-${i}`, name: exercise, muscle, sets, reps })),
  })),
});

export const TEMPLATES: Routine[] = [
  {
    id: BASE_TEMPLATE_ID,
    name: 'Empuje, tirón y pierna',
    phase: null,
    description: 'La rutina base del panel: cada grupo muscular, dos veces por semana.',
    sessions: PLAN.routine.map((_, i) => baseSession(i)),
  },
  example('ejemplo-definicion', 'Torso y pierna', 'deficit', 'Ejemplo: básicos pesados y poco volumen, para conservar la fuerza.', [
    ['Torso A', [['Press banca', 'Pecho', 3, '5-8'], ['Remo con pecho apoyado', 'Espalda', 3, '6-10'], ['Press militar', 'Hombro anterior', 2, '6-10'], ['Curl con barra', 'Bíceps', 2, '8-12']]],
    ['Pierna A', [['Sentadilla o hack', 'Cuádriceps', 3, '5-8'], ['Curl femoral tumbado', 'Femoral', 3, '8-12'], ['Gemelo de pie', 'Gemelo', 3, '8-15'], ['Crunch en polea', 'Abdomen', 2, '10-15']]],
    ['Torso B', [['Dominada o jalón al pecho', 'Espalda', 3, '6-10'], ['Press inclinado con mancuernas', 'Pecho', 3, '8-12'], ['Elevación lateral', 'Hombro lateral', 3, '12-20'], ['Extensión de tríceps en polea', 'Tríceps', 2, '10-15']]],
    ['Pierna B', [['Peso muerto rumano', 'Femoral', 3, '6-10'], ['Prensa', 'Cuádriceps', 3, '10-15'], ['Hip thrust', 'Glúteo', 2, '8-12'], ['Elevación de piernas', 'Abdomen', 2, '10-15']]],
  ]),
  example('ejemplo-mantenimiento', 'Cuerpo completo', 'maintenance', 'Ejemplo: tres sesiones completas, fáciles de encajar en la semana.', [
    ['Completo A', [['Sentadilla o hack', 'Cuádriceps', 3, '6-10'], ['Press banca', 'Pecho', 3, '6-10'], ['Remo en polea', 'Espalda', 3, '8-12'], ['Elevación lateral', 'Hombro lateral', 2, '12-20']]],
    ['Completo B', [['Peso muerto rumano', 'Femoral', 3, '6-10'], ['Press militar', 'Hombro anterior', 3, '6-10'], ['Dominada o jalón al pecho', 'Espalda', 3, '6-10'], ['Crunch en polea', 'Abdomen', 2, '10-15']]],
    ['Completo C', [['Prensa', 'Cuádriceps', 3, '10-15'], ['Press inclinado con mancuernas', 'Pecho', 3, '8-12'], ['Jalón agarre neutro', 'Espalda', 3, '8-12'], ['Hip thrust', 'Glúteo', 2, '8-12']]],
  ]),
  example('ejemplo-volumen', 'Torso, pierna y grupos', 'surplus', 'Ejemplo: más series por semana, para aprovechar las calorías de más.', [
    ['Torso', [['Press banca', 'Pecho', 4, '6-10'], ['Remo con pecho apoyado', 'Espalda', 4, '6-10'], ['Press militar', 'Hombro anterior', 3, '8-12'], ['Jalón agarre neutro', 'Espalda', 3, '8-12']]],
    ['Pierna', [['Sentadilla o hack', 'Cuádriceps', 4, '6-10'], ['Peso muerto rumano', 'Femoral', 3, '8-12'], ['Extensión de cuádriceps', 'Cuádriceps', 3, '12-15'], ['Gemelo de pie', 'Gemelo', 4, '8-15']]],
    ['Pecho y espalda', [['Press inclinado barra o máquina', 'Pecho', 4, '8-12'], ['Remo en polea', 'Espalda', 4, '8-12'], ['Aperturas en polea', 'Pecho', 3, '12-15'], ['Pullover en polea', 'Espalda', 3, '12-15']]],
    ['Pierna y glúteo', [['Prensa', 'Cuádriceps', 4, '10-15'], ['Hip thrust', 'Glúteo', 4, '8-12'], ['Curl femoral sentado', 'Femoral', 3, '10-15'], ['Gemelo sentado', 'Gemelo', 4, '10-20']]],
    ['Hombro y brazo', [['Elevación lateral en polea', 'Hombro lateral', 4, '12-20'], ['Pájaros en máquina', 'Hombro posterior', 3, '12-20'], ['Curl inclinado', 'Bíceps', 4, '10-15'], ['Extensión de tríceps sobre la cabeza', 'Tríceps', 4, '10-15']]],
  ]),
];

// ----------------------------------------------------------------------
// Rutina en uso

/** La rutina base, con las sesiones de los días que entrena. Vale mientras no se elija otra. */
export const baseRoutine = (state: AppState): Routine => ({
  ...TEMPLATES[0],
  sessions: TEMPLATES[0].sessions.filter((_, i) => trainsOn(state, i)),
});

/** La elegida para este cliente, o nulo si sigue con la base. */
export const chosenRoutine = (state: AppState) => state.routines?.find((r) => r.id === state.activeRoutine) ?? null;

export const activeRoutine = (state: AppState) => chosenRoutine(state) ?? baseRoutine(state);

/** Sesión de un día de la semana (0 = lunes). Nulo si descansa o si la rutina no tiene tantas sesiones. */
export const sessionOn = (state: AppState, weekday: number): RoutineSession | null =>
  trainsOn(state, weekday) ? (activeRoutine(state).sessions[trainingDaysOf(state).indexOf(weekday)] ?? null) : null;

/** Sin las de calentamiento */
export const countSets = (session: RoutineSession) => session.exercises.reduce((sum, e) => sum + workingSets(e), 0);

// La rutina base va en ciclos de 6 semanas y la última es de descarga. A las demás no se les supone.
export const followsCycle = (state: AppState) => {
  const routine = activeRoutine(state);
  return (routine.source?.id ?? routine.id) === BASE_TEMPLATE_ID;
};
/** Semana del ciclo, de 0 a 5 */
export const cycleWeek = (state: AppState, date: string) => Math.max(0, Math.floor(daysBetween(state.planStart, date) / 7)) % 6;
export const isDeload = (state: AppState, date: string) => followsCycle(state) && cycleWeek(state, date) === 5;

/** 45 s, 2 min, 1 min 30 s */
export const restLabel = (seconds: number) => {
  const [minutes, rest] = [Math.floor(seconds / 60), seconds % 60];
  return [minutes > 0 && `${minutes} min`, (rest > 0 || !minutes) && `${rest} s`].filter(Boolean).join(' ');
};
export const sessionsLabel = (count: number) => `${count} ${count === 1 ? 'sesión' : 'sesiones'}`;

export const fitsPhase = (routine: Routine, phase: Phase) => routine.phase === null || routine.phase === phase;
/** Primero las de su fase, luego las generales y al final las de otras fases */
export const byPhase = (phase: Phase) => (a: Routine, b: Routine) => {
  const rank = (r: Routine) => (r.phase === phase ? 0 : r.phase === null ? 1 : 2);
  return rank(a) - rank(b);
};

// ----------------------------------------------------------------------
// Copiar y guardar

export const newExercise = (): Exercise => ({ id: newId(), name: '', muscle: '', sets: 3, reps: '8-12', rest: 90 });
export const copySession = (session: RoutineSession): RoutineSession => ({
  ...session,
  id: newId(),
  exercises: session.exercises.map((e) => ({ ...e, id: newId() })),
});
export const newSession = (): RoutineSession => ({ id: newId(), name: '', exercises: [newExercise()] });
export const newRoutine = (phase: Phase | null = null): Routine => ({ id: newId(), name: '', description: '', phase, sessions: [newSession()] });

/** Copia suelta, sin nada en común con la original: cambiar una no toca la otra. */
export const copyRoutine = ({ source: _, ...routine }: Routine): Routine => ({
  ...routine,
  id: newId(),
  sessions: routine.sessions.map(copySession),
});

export const importTemplate = (template: Routine): Routine => ({
  ...copyRoutine(template),
  source: { id: template.id, name: template.name },
});

/** Si la rutina en uso tiene otro número de sesiones, los días de entreno se reparten de nuevo. */
function fitDays(state: AppState): AppState {
  const count = chosenRoutine(state)?.sessions.length;
  if (!count || count === trainingDaysOf(state).length) return state;
  return { ...state, routineDays: routineDaysFor(count), profile: { ...state.profile, trainingDays: count } };
}

/** `undefined` vuelve a la rutina base. */
export const chooseRoutine = (state: AppState, id: string | undefined): AppState => fitDays({ ...state, activeRoutine: id });

/** Añade la rutina o cambia la que ya había. */
export function saveRoutine(state: AppState, routine: Routine, use = false): AppState {
  const list = state.routines ?? [];
  const before = list.find((r) => r.id === routine.id);
  const next: AppState = {
    ...state,
    routines: before ? list.map((r) => (r.id === routine.id ? routine : r)) : [...list, routine],
    ...(use && { activeRoutine: routine.id }),
  };
  const resized = before && before.sessions.length !== routine.sessions.length;
  return use || (resized && state.activeRoutine === routine.id) ? fitDays(next) : next;
}

export const removeRoutine = (state: AppState, id: string): AppState => ({
  ...state,
  routines: state.routines?.filter((r) => r.id !== id),
  activeRoutine: state.activeRoutine === id ? undefined : state.activeRoutine,
});
