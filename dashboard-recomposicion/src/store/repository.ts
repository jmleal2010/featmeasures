import type { AppState } from 'src/types/progress';
import type { Plan, Client, CoachState } from 'src/types/coach';

import { z } from 'zod';

import { PLAN } from 'src/lib/plan';
import { EXTRAS } from 'src/lib/extra-measures';
import { BLOCK_TEMPLATES } from 'src/lib/blocks';
import { MAX_LOGO, LOGO_FORMAT } from 'src/lib/brand';
import { ALLERGEN_KEYS, NUTRIENT_KEYS } from 'src/lib/food';
import { MAX_REST, TEMPLATES, MAX_WEEKS, MAX_CARDIO, MAX_SESSIONS } from 'src/lib/routine';

import { LOCAL_USER } from 'src/auth/session';

import { PLANS, DAMIAN_PLAN, DAMIAN_PAYMENT } from './seed';

/**
 * Única puerta de entrada a los datos. Para pasar a fullstack basta con crear
 * otra implementación (por ejemplo, con fetch a /api) y cambiar `repository`.
 */
export interface CoachRepository {
  load(): Promise<CoachState | null>;
  /** Datos de la versión de un solo usuario, si los hay en este navegador */
  loadLegacy(): AppState | null;
  save(state: CoachState): Promise<void>;
  /** Avisa cuando otra pestaña guarda cambios, o al volver con «Atrás» a una página que no los ha visto */
  subscribe(listener: (state: CoachState) => void): () => void;
}

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optionalNumber = z.number().positive().optional();

export const profileSchema = z.object({
  bmrFormula: z.enum(['tenHaaf', 'mifflin', 'harris1919']).optional(),
  measured: z
    .object({ date, kcal: z.number().min(1000).max(7000), weight: z.number().min(40).max(250) })
    .optional(),
  sex: z.enum(['h', 'm']),
  height: z.number().min(130).max(220),
  age: z.number().min(18).max(90),
  activity: z.number().min(1.2).max(2.2),
  trainingDays: z.number().int().min(1).max(7),
  hip: optionalNumber,
  deficit: z.number().min(0.05).max(0.25),
  surplus: z.number().min(50).max(500),
  proteinPerKg: z.number().min(1.4).max(2.6),
  targetBodyFat: z.number().min(8).max(35),
  goalLeanMin: z.number().min(40).max(130),
  goalLeanMax: z.number().min(40).max(130),
  leanGainPerYear: z.number().min(0.5).max(3),
});

const macros = z.object({ p: z.number(), c: z.number(), f: z.number() });
const group = z.enum(['P', 'V', 'H', 'F', 'G']);
/** Dos semanas de pesajes diarios */
export const MAX_WEIGH_INS = 14;
const portions = z.array(z.tuple([z.string(), z.number().min(0).max(5000)]));

const allergen = z.enum(ALLERGEN_KEYS);
const foodsSchema = z.record(
  z.string(),
  macros.extend({
    name: z.string().min(1),
    source: z.string(),
    group: group.optional(),
    store: z.string().max(60).optional(),
    extra: z.partialRecord(z.enum(NUTRIENT_KEYS), z.number().min(0)).optional(),
    equivalent: z.object({ code: z.number(), name: z.string(), nutrients: z.array(z.enum(NUTRIENT_KEYS)) }).nullable().optional(),
    allergens: z.object({ contains: z.array(allergen), traces: z.array(allergen), note: z.string().max(300), checked: z.boolean() }).optional(),
  })
);
const blockSchema = z.object({
  id: z.string(),
  base: z.string().optional(),
  source: z.string().optional(),
  fixed: z.boolean().optional(),
  delta: macros.optional(),
  name: z.string(),
  when: z.string(),
  groups: z.array(z.object({ type: group, pick: z.number(), options: z.array(portions) })),
  dishes: z.array(z.object({ name: z.string(), items: portions, tip: z.string(), minutes: z.number().int().min(1).max(600).optional() })),
});

const dietSchema = z
  .object({
    foods: foodsSchema.optional(),
    blocks: z.array(blockSchema).min(1).optional(),
    days: z
      .record(
        z.string(),
        z.object({
          rest: z.boolean(),
          delta: macros.optional(),
          goal: macros.optional(),
          meals: z.array(
            z.object({
              block: z.string(),
              time: z.string(),
              items: z.array(z.object({ type: group, foods: portions.min(1), label: z.string().optional() })),
            })
          ),
        })
      )
      .optional(),
    cycle: z.number().int().min(1).max(5).optional(),
  })
  .refine((diet) => {
    const foods = diet.foods ?? PLAN.foods;
    const used = [
      ...(diet.blocks ?? []).flatMap((b) => [...b.groups.flatMap((g) => g.options.flat()), ...b.dishes.flatMap((d) => d.items)]),
      ...Object.values(diet.days ?? {}).flatMap((d) => d.meals.flatMap((m) => m.items.flatMap((i) => i.foods))),
    ];
    return used.every(([key]) => key in foods);
  }, 'El menú usa alimentos que no existen');

const phase = z.enum(['deficit', 'maintenance', 'surplus']);

const setType = z.enum(['normal', 'warmup', 'drop', 'restPause', 'myo', 'cluster', 'failure']);

export const progressionSchema = z.object({
  method: z.enum(['double', 'linear', 'percent', 'rir']),
  step: z.number().min(0.25).max(20),
  percent: z.number().min(30).max(100),
  rir: z.number().min(0).max(5),
});

export const workoutSchema = z.object({
  id: z.string(),
  date,
  routineId: z.string(),
  sessionId: z.string(),
  name: z.string(),
  deload: z.boolean().optional(),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string(),
        name: z.string(),
        planned: z.number().int().min(0),
        sets: z
          .array(
            z.object({
              type: setType,
              weight: z.number().min(0).max(1000).optional(),
              reps: z.number().int().min(0).max(999),
              extraReps: z.number().int().min(0).max(999).optional(),
              rir: z.number().min(0).max(10).optional(),
            })
          )
          .min(1),
      })
    )
    .min(1),
});

/** Vale para las plantillas, las rutinas de cliente y el editor */
export const routineSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1).max(60),
  description: z.string().max(300),
  phase: phase.nullable(),
  sessions: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().trim().min(1).max(40),
        exercises: z
          .array(
            z.object({
              id: z.string(),
              name: z.string().trim().min(1).max(80),
              muscle: z.string().trim().max(40),
              sets: z.number().int().min(1).max(20),
              reps: z.string().trim().min(1).max(20),
              rest: z.number().int().min(0).max(MAX_REST).optional(),
              notes: z.string().trim().max(200).optional(),
              media: z.string().regex(/^[a-z0-9-]{1,80}$/).optional(),
              superset: z.string().max(40).optional(),
              setTypes: z.array(setType).max(20).optional(),
              video: z.url({ protocol: /^https?$/ }).max(300).optional(),
              progression: progressionSchema.optional(),
            })
          )
          .min(1)
          .max(20),
      })
    )
    .min(1)
    .max(MAX_SESSIONS),
  weeks: z.array(z.object({ effort: z.string().trim().max(80), sets: z.number().int().min(-10).max(10).optional(), deload: z.boolean().optional() })).max(MAX_WEEKS).optional(),
  cardio: z.array(z.object({ id: z.string(), name: z.string().trim().min(1).max(60), minutes: z.number().int().min(1).max(600), times: z.number().int().min(1).max(14), notes: z.string().trim().max(200).optional() })).max(MAX_CARDIO).optional(),
  start: date.optional(),
  source: z.object({ id: z.string(), name: z.string() }).optional(),
});

const stateSchema = z.object({
  version: z.literal(1),
  profile: profileSchema,
  phase,
  phaseStart: date,
  planStart: date,
  adjustment: z.number(),
  menu: z.object({ date, weight: z.number().min(40).max(250), measured: optionalNumber, before: z.number().optional() }).optional(),
  reviewed: z.string().optional(),
  autoMenu: z.boolean().optional(),
  nutrientGoals: z.partialRecord(z.enum(NUTRIENT_KEYS), z.number().positive()).optional(),
  appliedDecisions: z.array(z.string()),
  measurements: z
    .array(
      z.object({
        date,
        weight: z.number().min(40).max(250),
        waist: z.number().min(50).max(200),
        neck: z.number().min(25).max(70),
        strength: z.enum(['same', 'worse']),
        weighIns: z.array(z.number().min(40).max(250)).max(MAX_WEIGH_INS).optional(),
        adherence: z.enum(['good', 'poor']).optional(),
        bench: optionalNumber,
        squat: optionalNumber,
        row: optionalNumber,
        notes: z.string().max(500).optional(),
        extra: z.partialRecord(z.enum(EXTRAS.map((e) => e.key)), z.number().positive()).optional(),
      })
    )
    .min(1),
  doneMeals: z.record(z.string(), z.array(z.number())),
  routineDays: z.array(z.number().int().min(0).max(6)).optional(),
  routines: z.array(routineSchema).optional(),
  activeRoutine: z.string().optional(),
  progression: progressionSchema.optional(),
  workouts: z.array(workoutSchema).optional(),
  cardio: z.array(z.object({ id: z.string(), date, name: z.string().min(1).max(60), minutes: z.number().int().min(1).max(600) })).optional(),
  weightOverrides: z.array(z.object({ exerciseId: z.string(), name: z.string(), weight: z.number().min(0).max(1000), date })).optional(),
  diet: dietSchema.optional(),
  habits: z
    .record(
      date,
      z.object({
        steps: z.number().min(0).max(100000).optional(),
        water: z.number().min(0).max(10).optional(),
        sleep: z.number().min(0).max(24).optional(),
        trained: z.boolean().optional(),
        menu: z.boolean().optional(),
      })
    )
    .optional(),
  goals: z
    .array(
      z.object({
        from: date,
        steps: z.number().positive(),
        water: z.number().positive(),
        sleep: z.number().positive(),
        weight: z.number().positive().nullable(),
        fat: z.number(),
        lean: z.number(),
        start: z.object({ weight: z.number().nullable(), fat: z.number().nullable(), lean: z.number().nullable() }),
      })
    )
    .min(1)
    .optional(),
});

export function parseState(input: unknown): AppState | null {
  const result = stateSchema.safeParse(input);
  return result.success ? (result.data as AppState) : null;
}

const text = z.string();
const color = z.enum(['primary', 'secondary', 'info', 'success', 'warning', 'error']);
const recurrence = z.union([z.literal(0), z.literal(1), z.literal(3), z.literal(6), z.literal(12)]);

const clientBase = z.object({
  id: text,
  name: text.min(1),
  email: text,
  phone: text,
  avatar: z.string().regex(/^data:image\/jpeg;base64,/).max(100_000).optional(),
  createdAt: date,
  status: z.enum(['active', 'paused']),
  goal: text,
  notes: text,
  log: z.array(z.object({ date: text, text, measurement: date.optional() })),
  state: stateSchema,
});
const payment = z.object({
  id: text,
  clientId: text,
  planId: text.optional(),
  concept: text,
  amount: z.number().min(0),
  date,
  paidAt: date.nullable(),
});
const events = z.array(
  z.object({
    id: text,
    title: text.min(1),
    clientId: text.nullable(),
    type: z.enum(['review', 'measurement', 'training', 'call', 'other']),
    allDay: z.boolean(),
    start: text,
    end: text.optional(),
    notes: text,
  })
);

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

const coachSchema = z
  .object({
    version: z.literal(2),
    clients: z.array(
      clientBase.extend({
        status: z.enum(['pending', 'active', 'paused']),
        interest: z.object({ planId: text.nullable(), month }).nullable().default(null),
        state: stateSchema.nullable(),
        plan: z.object({ planId: text, name: text, price: z.number(), recurrence, weeks: z.number(), start: date }).nullable(),
        photos: z.array(z.object({ id: text, date, pose: z.enum(['front', 'side', 'back', 'other']), note: text })),
        files: z.array(z.object({ id: text, name: text.min(1), size: z.number().min(0), date, kind: z.enum(['ficha', 'other']) })).default([]),
        intake: z.object({ date: date.nullable(), source: text, answers: z.record(text, z.string().max(5000)) }).optional(),
        avoid: z.object({ allergens: z.array(allergen), foods: z.array(z.object({ key: text, name: text })) }).optional(),
      })
    ),
    plans: z.array(
      z.object({
        id: text,
        name: text.min(1),
        description: text,
        features: z.array(text),
        price: z.number().min(0),
        recurrence,
        weeks: z.number().int().min(1).max(104),
        color,
      })
    ),
    payments: z.array(payment),
    events,
    // Los datos guardados antes de las plantillas empiezan con las de ejemplo
    routines: z.array(routineSchema).default(TEMPLATES),
    foods: foodsSchema.default(PLAN.foods),
    blocks: z.array(blockSchema.extend({ description: z.string().max(300).optional() })).default(BLOCK_TEMPLATES),
    menus: z.array(z.object({ id: text, name: text.min(1), description: text.optional(), goals: z.object({ training: macros, rest: macros }).optional(), diet: dietSchema })).optional(),
    autoMenu: z.boolean().default(true),
    notices: z
      .array(
        z.object({
          id: z.string(),
          clientId: z.string(),
          date,
          kind: z.enum(['fix', 'away', 'goal', 'over', 'approve']),
          title: z.string(),
          text: z.string(),
          reviewed: z.boolean().optional(),
        })
      )
      .default([]),
    brand: z
      .object({
        name: z.string().max(60).optional(),
        logo: z.string().regex(LOGO_FORMAT).max(MAX_LOGO).optional(),
        color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
      })
      .optional(),
    // Los posibles clientes iban aparte: ahora son clientes pendientes
    leads: z
      .array(
        z.object({
          id: text,
          name: text.min(1),
          email: text,
          phone: text,
          planId: text.nullable(),
          month,
          notes: text,
          createdAt: date,
        })
      )
      .optional(),
  })
  .refine((s) => s.clients.every((c) => c.status === 'pending' || c.state), 'Faltan los datos de partida de un cliente')
  .refine(
    (s) => s.payments.every((p) => s.clients.some((c) => c.id === p.clientId)),
    'Hay cobros de clientes que no existen'
  );

// ----------------------------------------------------------------------
// Versión 1: había suscripciones mensuales aparte de los planes

const coachV1Schema = z.object({
  version: z.literal(1),
  clients: z.array(clientBase.extend({ tariffId: text.nullable(), plan: z.object({ start: date }).nullable() })),
  tariffs: z.array(
    z.object({ id: text, name: text.min(1), price: z.number().min(0), months: z.number(), color, description: text })
  ),
  payments: z.array(payment),
  events,
});

/** Las tres suscripciones de ejemplo pasan a los packs nuevos, salvo que se les cambiara el precio o el nombre */
const RENAMED: Record<string, { id: string; name: string; price: number }> = {
  basica: { id: 'basic', name: 'Básica', price: 39 },
  premium: { id: 'pro', name: 'Premium', price: 69 },
  elite: { id: 'elite', name: 'Élite', price: 119 },
};

/** Los clientes, mediciones, citas y cobros se conservan. Las suscripciones creadas a mano pasan a ser planes. */
function migrateV1(old: z.infer<typeof coachV1Schema>): CoachState {
  const untouched = new Set(old.tariffs.filter((t) => RENAMED[t.id]?.price === t.price && RENAMED[t.id].name === t.name).map((t) => t.id));
  const own = old.tariffs
    .filter((t) => !untouched.has(t.id))
    .map(({ months, ...t }): Plan => ({ ...t, id: `v1-${t.id}`, features: [], weeks: 12, recurrence: ([1, 3, 6, 12] as const).find((m) => m === months) ?? 1 }));
  const plans = [...PLANS, ...own];
  const clients = old.clients.map(({ tariffId, plan: assigned, ...c }): Client => {
    const base = { ...(c as Omit<Client, 'plan' | 'photos' | 'files' | 'interest'>), photos: [], files: [], interest: null };
    if (c.id === 'damian') {
      const log = c.log.map((l) => (l.text === 'Plan asignado: Definición' ? { ...l, text: 'Plan contratado: Elite' } : l));
      return { ...base, log, plan: DAMIAN_PLAN(c.createdAt) };
    }
    const plan = tariffId ? plans.find((p) => p.id === (untouched.has(tariffId) ? RENAMED[tariffId].id : `v1-${tariffId}`)) : null;
    if (!plan) return { ...base, plan: null };
    const { id, name, price, recurrence: every, weeks } = plan;
    return { ...base, plan: { planId: id, name, price, recurrence: every, weeks, start: assigned?.start ?? c.createdAt } };
  });
  // Los cobros mensuales del cliente de prueba se quedan en uno, el del plan
  const test = clients.find((c) => c.id === 'damian');
  const payments = old.payments.filter((p) => !p.id.startsWith('damian:'));
  return { version: 2, plans, clients, payments: test ? [...payments, DAMIAN_PAYMENT(test.createdAt)] : payments, events: old.events, routines: TEMPLATES, foods: PLAN.foods, blocks: BLOCK_TEMPLATES, autoMenu: true, notices: [] };
}

const fromLead = ({ planId, month: start, ...lead }: NonNullable<z.infer<typeof coachSchema>['leads']>[number]): Client => ({
  ...lead,
  status: 'pending',
  interest: { planId, month: start },
  goal: '',
  plan: null,
  photos: [],
  files: [],
  log: [{ date: `${lead.createdAt}T10:00:00`, text: 'Alta como pendiente' }],
  state: null,
});

export function parseCoach(input: unknown): CoachState | null {
  const result = coachSchema.safeParse(input);
  if (result.success) {
    const { leads = [], ...state } = result.data;
    return { ...state, clients: [...state.clients, ...leads.map(fromLead)] } as CoachState;
  }
  const old = coachV1Schema.safeParse(input);
  return old.success ? migrateV1(old.data) : null;
}

const KEY = 'fitmeasures:v2';
/** Se lee si no hay nada más nuevo, y no se toca: sirve de copia */
const OLD_KEY = 'fitmeasures:v1';
const LEGACY_KEY = 'recomposicion:v1';

/** Cada cuenta tiene sus datos. El usuario local conserva los de siempre, y solo él lee los de versiones viejas. */
export const repositoryOf = (user: string): CoachRepository => {
  const local = user === LOCAL_USER;
  const key = local ? KEY : `${KEY}:${user}`;
  return {
    async load() {
      const raw = localStorage.getItem(key) ?? (local ? localStorage.getItem(OLD_KEY) : null);
      if (!raw) return null;
      const state = parseCoach(JSON.parse(raw));
      if (!state) throw new Error('Los datos guardados no son válidos');
      return state;
    },
    loadLegacy() {
      if (!local) return null;
      try {
        return parseState(JSON.parse(localStorage.getItem(LEGACY_KEY) ?? 'null'));
      } catch {
        return null;
      }
    },
    async save(state) {
      localStorage.setItem(key, JSON.stringify(state));
    },
    subscribe(listener) {
      const read = () => {
        // Lo último guardado, no lo que trae el evento: así todas las pestañas acaban con lo mismo
        const raw = localStorage.getItem(key);
        const state = raw && parseCoach(JSON.parse(raw));
        if (state) listener(state);
      };
      const onStorage = (event: StorageEvent) => event.key === key && read();
      const onShow = (event: PageTransitionEvent) => event.persisted && read();
      window.addEventListener('storage', onStorage);
      window.addEventListener('pageshow', onShow);
      return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener('pageshow', onShow);
      };
    },
  };
};
