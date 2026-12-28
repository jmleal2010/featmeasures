import type { AppState } from 'src/types/progress';

import { z } from 'zod';

/**
 * Única puerta de entrada a los datos. Para pasar a fullstack basta con crear
 * otra implementación (por ejemplo, con fetch a /api/progress) y cambiar `repository`.
 */
export interface ProgressRepository {
  load(): Promise<AppState | null>;
  save(state: AppState): Promise<void>;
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

const schema = z.object({
  version: z.literal(1),
  profile: profileSchema,
  phase: z.enum(['deficit', 'maintenance', 'surplus']),
  phaseStart: date,
  planStart: date,
  adjustment: z.number(),
  appliedDecisions: z.array(z.string()),
  measurements: z
    .array(
      z.object({
        date,
        weight: z.number().min(40).max(250),
        waist: z.number().min(50).max(200),
        neck: z.number().min(25).max(70),
        strength: z.enum(['same', 'worse']),
        bench: optionalNumber,
        squat: optionalNumber,
        row: optionalNumber,
        notes: z.string().max(500).optional(),
      })
    )
    .min(1),
  doneMeals: z.record(z.string(), z.array(z.number())),
});

export function parseState(input: unknown): AppState | null {
  const result = schema.safeParse(input);
  return result.success ? (result.data as AppState) : null;
}

const KEY = 'recomposicion:v1';

export const repository: ProgressRepository = {
  async load() {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const state = parseState(JSON.parse(raw));
    if (!state) throw new Error('Los datos guardados no son válidos');
    return state;
  },
  async save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  },
};
