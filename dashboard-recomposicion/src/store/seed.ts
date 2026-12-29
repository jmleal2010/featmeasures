import type { AppState, Measurement } from 'src/types/progress';
import type { Plan, Client, Payment, CoachState } from 'src/types/coach';

import { PLAN } from 'src/lib/plan';
import { todayISO } from 'src/lib/coach';
import { TEMPLATES } from 'src/lib/routine';
import { BLOCK_TEMPLATES } from 'src/lib/blocks';
import { addDays, nextMonday } from 'src/lib/format';

// ----------------------------------------------------------------------

/** Packs de ejemplo: los precios son inventados. */
export const PLANS: Plan[] = [
  {
    id: 'basic', name: 'Basic', price: 99, recurrence: 0, weeks: 4, color: 'info',
    description: 'Para empezar con una pauta clara.',
    features: ['Menú semanal adaptado', 'Rutina de entrenamiento', '1 revisión al final'],
  },
  {
    id: 'pro', name: 'Pro', price: 249, recurrence: 0, weeks: 12, color: 'primary',
    description: 'Seguimiento completo, con ajustes frecuentes.',
    features: ['Todo lo de Basic', 'Medición y ajuste cada 15 días', 'Menú y bloques a medida', 'Consultas por mensaje'],
  },
  {
    id: 'elite', name: 'Elite', price: 449, recurrence: 0, weeks: 24, color: 'warning',
    description: 'Acompañamiento cercano con sesiones presenciales.',
    features: ['Todo lo de Pro', 'Sesiones presenciales', 'Revisión semanal', 'Fotos de progreso comentadas'],
  },
];

const JUAN_START = '2026-12-22';

/** Datos con los que nació el panel, cuando era para una sola persona. */
const JUAN_STATE: AppState = {
  version: 1,
  profile: {
    sex: 'h',
    height: 185,
    age: 36,
    activity: 1.55,
    trainingDays: 6,
    deficit: 0.15,
    surplus: 200,
    proteinPerKg: 2,
    targetBodyFat: 15,
    goalLeanMin: 100,
    goalLeanMax: 105,
    leanGainPerYear: 1.5,
  },
  phase: 'deficit',
  phaseStart: JUAN_START,
  planStart: nextMonday(JUAN_START),
  adjustment: 0,
  appliedDecisions: [],
  measurements: [{ date: JUAN_START, weight: 108, waist: 97, neck: 47, strength: 'same', notes: 'Medición inicial' }],
  doneMeals: {},
};

// Cliente de prueba: una medición cada 15 días [peso, cintura, cuello, banca, sentadilla, remo]
const DAMIAN: [number, number, number, number, number, number][] = [
  [91.8, 98, 40, 80, 105, 70],
  [90.7, 97, 40, 80, 107.5, 70],
  [90.1, 96, 39.5, 82.5, 110, 72.5],
  [89.2, 95.5, 39.5, 82.5, 110, 72.5],
  [88.6, 94.5, 39.5, 85, 112.5, 75],
  [88.4, 93.5, 39.5, 85, 115, 75],
  [87.5, 92.5, 39.5, 85, 115, 77.5],
  [86.8, 92, 39.5, 87.5, 117.5, 77.5],
];

export const DAMIAN_PLAN = (start: string) => {
  const { id, name, price, recurrence, weeks } = PLANS[2];
  return { planId: id, name, price, recurrence, weeks, start };
};

export const DAMIAN_PAYMENT = (start: string): Payment => ({
  id: 'damian:plan', clientId: 'damian', planId: 'elite', concept: 'Plan Elite', amount: PLANS[2].price, date: start, paidAt: start,
});

function damian(today: string): Client {
  const last = addDays(today, -2);
  const start = addDays(last, -15 * (DAMIAN.length - 1));
  const measurements: Measurement[] = DAMIAN.map(([weight, waist, neck, bench, squat, row], i) => ({
    date: addDays(start, i * 15),
    weight,
    waist,
    neck,
    bench,
    squat,
    row,
    strength: 'same',
    ...(i === 0 && { notes: 'Medición inicial' }),
  }));
  return {
    id: 'damian',
    name: 'Damián',
    email: 'damian@example.com',
    phone: '600 000 000',
    createdAt: start,
    status: 'active',
    interest: null,
    goal: 'Bajar de 85 kg sin perder fuerza en los básicos.',
    notes: 'Cliente de prueba: sus datos son inventados.',
    plan: DAMIAN_PLAN(start),
    photos: [],
    files: [],
    log: [
      { date: `${start}T10:00:00`, text: 'Alta como cliente' },
      { date: `${start}T10:30:00`, text: 'Plan contratado: Elite' },
    ],
    state: {
      ...JUAN_STATE,
      phaseStart: start,
      planStart: nextMonday(start),
      profile: { ...JUAN_STATE.profile, height: 178, age: 31, activity: 1.5, goalLeanMin: 72, goalLeanMax: 75, bmrFormula: 'tenHaaf' },
      measurements,
    },
  };
}

/** Primer arranque: conserva los datos de la versión anterior y añade el cliente de prueba. */
export function createSeed(legacy: AppState | null, today = todayISO()): CoachState {
  const juanState = legacy ?? JUAN_STATE;
  const juan: Client = {
    id: 'juan',
    name: 'Juan',
    email: '',
    phone: '',
    createdAt: juanState.measurements[0].date,
    status: 'active',
    interest: null,
    goal: 'Llegar a 100–105 kg de masa magra.',
    notes: '',
    plan: null,
    photos: [],
    files: [],
    log: [{ date: `${juanState.measurements[0].date}T10:00:00`, text: 'Alta como cliente' }],
    state: juanState,
  };
  const client = damian(today);
  const at = (days: number, hour: string) => `${addDays(today, days)}T${hour}:00`;
  const event = { clientId: 'damian', allDay: false, notes: '' };
  return {
    version: 2,
    plans: PLANS,
    routines: TEMPLATES,
    foods: PLAN.foods,
    blocks: BLOCK_TEMPLATES,
    autoMenu: true,
    notices: [],
    clients: [client, juan],
    payments: [DAMIAN_PAYMENT(client.createdAt)],
    events: [
      { ...event, id: 'e1', title: 'Entrenamiento con Damián', type: 'training', start: at(1, '18:00'), end: at(1, '19:00') },
      { ...event, id: 'e2', title: 'Revisión de Damián', type: 'review', start: at(6, '10:00'), end: at(6, '10:45') },
      { ...event, id: 'e3', title: 'Medición de Damián', type: 'measurement', start: at(13, '09:00'), end: at(13, '09:30') },
    ],
  };
}

/** Una cuenta nueva: las plantillas y los planes de su perfil, con un cliente de ejemplo para verlo todo. Se puede borrar. */
export function createNew({ food, training }: { food: boolean; training: boolean }): CoachState {
  const seed = createSeed(null);
  return {
    ...seed,
    plans: PLANS.map((p) => ({ ...p, features: p.features.filter((f) => (food || !f.startsWith('Menú')) && (training || !f.startsWith('Rutina'))) })),
    clients: seed.clients
      .filter((c) => c.id === 'damian')
      .map((c) => ({ ...c, name: 'Damián (ejemplo)', notes: 'Cliente de ejemplo con datos inventados. Puedes borrarlo desde su ficha rápida.' })),
    payments: [], // un cobro inventado se sumaría a los ingresos de verdad
    events: seed.events.filter((e) => training || e.type !== 'training'),
  };
}
