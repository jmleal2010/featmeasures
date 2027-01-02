import type { Macros } from './progress';

export type GroupType = 'P' | 'V' | 'H' | 'F' | 'G';
export type FoodPortion = [string, number];
/** `group` solo en los alimentos añadidos a mano: los del plan base ya lo tienen por sus bloques */
export type Food = {
  name: string;
  p: number;
  c: number;
  f: number;
  source: string;
  group?: GroupType;
  /** Supermercado donde se compra */
  store?: string;
  /** Opcionales, por 100 g. Sin valor: no se sabe, que no es lo mismo que cero. */
  extra?: Partial<Record<Nutrient, number>>;
  allergens?: FoodAllergens;
  /** Nulo: no tiene. Sin valor: la propuesta para el plan base, si la hay. */
  equivalent?: Equivalent | null;
};
export type Nutrient = 'fiber' | 'sugars' | 'saturated' | 'salt' | 'calcium' | 'iron' | 'magnesium' | 'potassium' | 'vitaminD' | 'vitaminB12'
  | 'zinc' | 'iodine' | 'selenium' | 'folate' | 'vitaminA' | 'vitaminC' | 'vitaminE' | 'vitaminB6';
/** Alimento de CIQUAL del que salen los datos de `nutrients` */
export type Equivalent = { code: number; name: string; nutrients: Nutrient[] };
/** Los 14 de declaración obligatoria en la UE, con el nombre que usa Open Food Facts */
export type Allergen =
  | 'gluten' | 'crustaceans' | 'eggs' | 'fish' | 'peanuts' | 'soybeans' | 'milk' | 'nuts'
  | 'celery' | 'mustard' | 'sesame-seeds' | 'sulphur-dioxide-and-sulphites' | 'lupin' | 'molluscs';
/** `checked`: el profesional ha mirado la etiqueta. Sin marcar, el alimento sale como «Sin comprobar». */
export type FoodAllergens = { contains: Allergen[]; traces: Allergen[]; note: string; checked: boolean };
export type MealItem = { type: GroupType; foods: FoodPortion[]; label?: string };
export type Meal = { block: string; time: string; items: MealItem[] };
/**
 * `rest`: se escribió como día de descanso, aunque luego se use en otro.
 * `delta`: diferencia con el plan base cuando se escribieron las cantidades. Sin valor, son las del plan base.
 * `goal`: objetivo del día cuando se escribió. Solo en los que no tienen tres comidas principales: con él, al cambiar el
 * objetivo cambia el día entero y no tres partes fijas.
 */
export type PlanDay = { rest: boolean; meals: Meal[]; delta?: Macros; goal?: Macros };
export type Block = {
  id: string;
  /** Bloque del plan base del que se copió */
  base?: string;
  delta?: Macros;
  /** Plantilla de la que se copió */
  source?: string;
  /** Extra: sus cantidades no cambian con el objetivo del cliente */
  fixed?: boolean;
  name: string;
  when: string;
  groups: { type: GroupType; pick: number; options: FoodPortion[][] }[];
  dishes: { name: string; items: FoodPortion[]; /** Preparación */ tip: string; minutes?: number }[];
};
/** Plantilla global. Sus cantidades son para el día de entreno del plan base. */
export type BlockTemplate = Block & { description?: string };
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

/**
 * Lo que un cliente no debe o no quiere comer. Lo apunta el profesional, nunca sale solo del cuestionario.
 * Cada alimento lleva su nombre: así se reconoce con otra clave, o si se borra y vuelve.
 */
export type Avoid = { allergens: Allergen[]; foods: { key: string; name: string }[] };

/** Lo que el profesional ha cambiado para un cliente. Lo que falta sale del plan base. */
export type CustomDiet = {
  foods?: Record<string, Food>;
  blocks?: Block[];
  /** Días cambiados del menú, por `semana-día` */
  days?: Record<string, PlanDay>;
  /** Semanas que dura el menú antes de repetirse. Sin valor: las cinco. Las que no se usan no se borran. */
  cycle?: number;
};

/** Menú de hasta cinco semanas para copiar a otros clientes. `diet` lleva todos los días, con los bloques y alimentos que usan. */
export type MenuTemplate = { id: string; name: string; description?: string; goals?: DayGoals; diet: CustomDiet };

/** Lo que debería sumar un día, según se entrene o se descanse */
export type DayGoals = { training: Macros; rest: Macros };
