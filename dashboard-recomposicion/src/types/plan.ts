import type { Macros } from './progress';

export type GroupType = 'P' | 'V' | 'H' | 'F' | 'G';
export type FoodPortion = [string, number];
/** `group` solo en los alimentos añadidos a mano: los del plan base ya lo tienen por sus bloques */
export type Food = { name: string; p: number; c: number; f: number; source: string; group?: GroupType };
export type MealItem = { type: GroupType; foods: FoodPortion[]; label?: string };
export type Meal = { block: string; time: string; items: MealItem[] };
/**
 * `rest`: se escribió como día de descanso, aunque luego se use en otro.
 * `delta`: diferencia con el plan base cuando se escribieron las cantidades. Sin valor, son las del plan base.
 */
export type PlanDay = { rest: boolean; meals: Meal[]; delta?: Macros };
export type Block = {
  id: string;
  /** Bloque del plan base del que se copió */
  base?: string;
  delta?: Macros;
  name: string;
  when: string;
  groups: { type: GroupType; pick: number; options: FoodPortion[][] }[];
  dishes: { name: string; items: FoodPortion[]; tip: string }[];
};
export type RoutineDay = {
  day: string;
  name: string;
  exercises: { name: string; sets: number; reps: string; muscle: string }[];
};
export type PlanData = {
  foods: Record<string, Food>;
  blocks: Block[];
  weeks: PlanDay[][];
  routine: RoutineDay[];
};

/** Lo que el profesional ha cambiado para un cliente. Lo que falta sale del plan base. */
export type CustomDiet = {
  foods?: Record<string, Food>;
  blocks?: Block[];
  /** Días cambiados del menú, por `semana-día` */
  days?: Record<string, PlanDay>;
};
