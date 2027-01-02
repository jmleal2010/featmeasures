import type { Nutrient, CustomDiet } from './plan';
import type { Routine, Workout, CardioLog, Progression, WeightOverride } from './routine';

export type Sex = 'h' | 'm';
export type Phase = 'deficit' | 'maintenance' | 'surplus';
export type Macros = { p: number; c: number; f: number };

export type BmrFormula = 'tenHaaf' | 'mifflin' | 'harris1919';

export type Profile = {
  /** Sin valor en perfiles antiguos: Mifflin-St Jeor */
  bmrFormula?: BmrFormula;
  /** Gasto diario calculado con comida y peso reales. Sustituye a la fórmula. */
  measured?: { date: string; kcal: number; weight: number };
  sex: Sex;
  height: number;
  age: number;
  activity: number;
  trainingDays: number;
  hip?: number;
  deficit: number; // fracción: 0.15
  surplus: number; // kcal al día
  proteinPerKg: number;
  targetBodyFat: number;
  goalLeanMin: number;
  goalLeanMax: number;
  leanGainPerYear: number;
};

/** Perímetros en cm (pecho, brazo, muslo) y pliegues en mm (los seis restantes) */
export type ExtraKey = 'chest' | 'arm' | 'thigh' | 'triceps' | 'subscapular' | 'supraspinal' | 'abdominal' | 'thighFold' | 'calf';

export type Measurement = {
  date: string; // YYYY-MM-DD
  /** La media de `weighIns`, si se apuntaron sueltos */
  weight: number;
  /** Cada pesaje de esos días. Sin valor: una media de 3, que es lo que se pide. */
  weighIns?: number[];
  waist: number;
  neck: number;
  strength: 'same' | 'worse';
  /** Si ha seguido la dieta desde la última vez. Sin valor: no se apuntó. */
  adherence?: 'good' | 'poor';
  bench?: number;
  squat?: number;
  row?: number;
  notes?: string;
  /** Solo seguimiento (`src/lib/extra-measures`). Sin valor si no se midió nada más. */
  extra?: Partial<Record<ExtraKey, number>>;
};

export type BodyGoal = 'weight' | 'fat' | 'lean';

/** Metas vigentes desde `from`. `start` es de dónde partía al ponerse cada una. */
export type Goals = {
  from: string;
  steps: number;
  water: number; // litros
  sleep: number; // horas
  weight: number | null;
  fat: number;
  lean: number;
  start: Record<BodyGoal, number | null>;
};

export type HabitDay = {
  steps?: number;
  water?: number;
  sleep?: number;
  trained?: boolean;
  /** Solo si no coincide con las comidas marcadas en el menú */
  menu?: boolean;
};

export type AppState = {
  version: 1;
  profile: Profile;
  phase: Phase;
  phaseStart: string;
  planStart: string;
  adjustment: number;
  /** Peso aprobado para calcular las cantidades. Sin valor: el de la última medición. */
  menu?: {
    date: string;
    weight: number;
    /** Lo que marcaba esa medición: si ya no coincide, se corrigió o se borró después */
    measured?: number;
    /** Ajuste de calorías que tenía antes de aprobarlo */
    before?: number;
  };
  /** Última medición ya revisada (`reviewKey`) */
  reviewed?: string;
  /** Sin valor: lo que diga el ajuste general */
  autoMenu?: boolean;
  /** Objetivos diarios puestos a mano. Sin valor: los de la EFSA para su sexo y edad. */
  nutrientGoals?: Partial<Record<Nutrient, number>>;
  appliedDecisions: string[];
  measurements: Measurement[];
  doneMeals: Record<string, number[]>;
  /** Días con entrenamiento: 0 = lunes … 6 = domingo. Sin valor: de lunes a sábado. */
  routineDays?: number[];
  /** Rutinas propias del cliente, creadas para él o copiadas de una plantilla */
  routines?: Routine[];
  /** La que sigue ahora. Sin valor: la rutina base. */
  activeRoutine?: string;
  /** Cómo le suben los pesos. Sin valor: doble progresión. */
  progression?: Progression;
  /** Entrenos registrados, del más antiguo al más reciente */
  workouts?: Workout[];
  weightOverrides?: WeightOverride[];
  cardio?: CardioLog[];
  habits?: Record<string, HabitDay>;
  /** Cada cambio de metas, del más antiguo al más reciente */
  goals?: Goals[];
  diet?: CustomDiet;
};
