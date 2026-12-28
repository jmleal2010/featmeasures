export type GroupType = 'P' | 'V' | 'H' | 'F' | 'G';
export type FoodPortion = [string, number];
export type Food = { name: string; p: number; c: number; f: number; source: string };
export type MealItem = { type: GroupType; foods: FoodPortion[]; label?: string };
export type Meal = { block: string; time: string; items: MealItem[] };
export type PlanDay = { rest: boolean; meals: Meal[] };
export type Block = {
  id: string;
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
