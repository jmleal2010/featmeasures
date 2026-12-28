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

export type Measurement = {
  date: string; // YYYY-MM-DD
  weight: number;
  waist: number;
  neck: number;
  strength: 'same' | 'worse';
  bench?: number;
  squat?: number;
  row?: number;
  notes?: string;
};

export type AppState = {
  version: 1;
  profile: Profile;
  phase: Phase;
  phaseStart: string;
  planStart: string;
  adjustment: number;
  appliedDecisions: string[];
  measurements: Measurement[];
  doneMeals: Record<string, number[]>;
};
