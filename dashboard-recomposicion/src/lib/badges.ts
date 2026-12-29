import type { BodyGoal } from 'src/types/progress';
import type { Metric, HabitRecord } from './habits';
import type { TrackedClient } from 'src/types/coach';
import type { PaletteColorKey } from 'src/theme/core';
import type { IconifyName } from 'src/components/iconify';

import { createDiet } from './plan';
import { num, toISO, addDays, daysBetween } from './format';
import { goalPoints, bodyValues, goalPercent, reachesGoal, currentGoals, habitRecords } from './habits';

// ----------------------------------------------------------------------
// Las insignias no se guardan: salen de las mediciones y del registro diario. Si se corrige un dato
// mal apuntado, el premio que dependía de él también se corrige.

type Point = { date: string; value: number };
type Context = { client: TrackedClient; records: HabitRecord[] };
type Result = {
  points: Point[];
  /** Valor actual, si puede bajar. Sin él se usa el máximo alcanzado. */
  now?: number;
  /** Texto en lugar de «valor de meta» */
  status?: string;
};

export type BadgeCategory = 'goals' | 'habits' | 'consistency';

export const BADGE_CATEGORIES: Record<BadgeCategory, string> = {
  goals: 'Objetivos',
  habits: 'Hábitos',
  consistency: 'Constancia',
};

type Definition = {
  id: string;
  category: BadgeCategory;
  title: string;
  description: string;
  icon: IconifyName;
  color: PaletteColorKey;
  unit: string;
  decimals?: number;
  tiers: number[];
  evaluate: (context: Context) => Result;
};

/** Cuenta los días que cumplen la condición */
const count = (dates: string[]): Result => ({ points: dates.map((date, i) => ({ date, value: i + 1 })) });
const daysWith = (records: HabitRecord[], test: (r: HabitRecord) => boolean) => count(records.filter(test).map((r) => r.date));

const metricBadge = (metric: Metric) => ({ evaluate: ({ records }: Context) => daysWith(records, (r) => reachesGoal(r, metric)) });

function bodyGoal(key: BodyGoal, unit: string) {
  return ({ client: { state } }: Context): Result => {
    const goals = currentGoals(state);
    const target = goals[key];
    const value = bodyValues(state)[key];
    const points = goalPoints(state, key);
    if (target === null) return { points, now: 0, status: 'Falta ponerle un peso objetivo en Metas' };
    if (value === null) return { points, now: 0, status: 'Revisa cintura y cuello en la última medición' };
    const percent = goalPercent(goals, key, value);
    const status = `Ahora ${num(value, 1)} ${unit} · objetivo ${num(target, 1)} ${unit}`;
    return { points, now: percent ?? 0, status: percent === null ? `${status} (ya partía de ahí)` : status };
  };
}

const DAYS = [7, 30, 90];

const BADGES: Definition[] = [
  { id: 'weight', category: 'goals', title: 'Peso objetivo', description: 'Llega al peso que os habéis marcado.', icon: 'solar:scale-bold', color: 'primary', unit: '%', tiers: [100], evaluate: bodyGoal('weight', 'kg') },
  { id: 'path', category: 'goals', title: 'Camino a su peso', description: 'Recorre el 25, el 50 y el 75 % del camino hasta su peso.', icon: 'solar:flag-bold', color: 'info', unit: '%', tiers: [25, 50, 75], evaluate: bodyGoal('weight', 'kg') },
  { id: 'fat', category: 'goals', title: 'Grasa objetivo', description: 'Baja hasta su porcentaje de grasa objetivo.', icon: 'solar:target-bold', color: 'warning', unit: '%', tiers: [100], evaluate: bodyGoal('fat', '%') },
  { id: 'lean', category: 'goals', title: 'Masa magra objetivo', description: 'Alcanza el mínimo de masa magra que busca.', icon: 'solar:body-bold', color: 'secondary', unit: '%', tiers: [100], evaluate: bodyGoal('lean', 'kg') },
  {
    id: 'waist', category: 'goals', title: 'Menos cintura', description: 'Pierde 2, 5 y 10 cm de cintura desde el primer día.', icon: 'solar:ruler-angular-bold', color: 'error', unit: 'cm', decimals: 1, tiers: [2, 5, 10],
    evaluate: ({ client }) => {
      const list = client.state.measurements;
      const points = list.map((m) => ({ date: m.date, value: list[0].waist - m.waist }));
      return { points, now: Math.max(0, points[points.length - 1].value) };
    },
  },
  {
    id: 'strength', category: 'goals', title: 'Más fuerza', description: 'Mejora un 5, un 10 y un 20 % en banca, sentadilla o remo.', icon: 'solar:dumbbell-large-minimalistic-bold', color: 'success', unit: '%', decimals: 1, tiers: [5, 10, 20],
    evaluate: ({ client }) => {
      const list = client.state.measurements;
      return {
        points: list.map((m) => ({
          date: m.date,
          value: Math.max(0, ...(['bench', 'squat', 'row'] as const).map((lift) => {
            const first = list.find((x) => x[lift])?.[lift];
            return first && m[lift] ? (m[lift] / first - 1) * 100 : 0;
          })),
        })),
      };
    },
  },
  { id: 'steps', category: 'habits', title: 'Pasos', description: 'Días en los que llega a su meta de pasos.', icon: 'solar:walking-bold', color: 'primary', unit: 'días', tiers: DAYS, ...metricBadge('steps') },
  { id: 'water', category: 'habits', title: 'Agua', description: 'Días en los que bebe lo que se ha propuesto.', icon: 'solar:waterdrops-bold', color: 'info', unit: 'días', tiers: DAYS, ...metricBadge('water') },
  { id: 'sleep', category: 'habits', title: 'Descanso', description: 'Noches en las que duerme sus horas.', icon: 'solar:moon-sleep-bold', color: 'secondary', unit: 'noches', tiers: DAYS, ...metricBadge('sleep') },
  { id: 'training', category: 'habits', title: 'Entrenos', description: 'Sesiones de entrenamiento hechas.', icon: 'solar:heart-bold', color: 'error', unit: 'sesiones', tiers: [10, 50, 150], evaluate: ({ records }) => daysWith(records, (r) => r.trained) },
  { id: 'menu', category: 'habits', title: 'Menú cumplido', description: 'Días en los que sigue todas las comidas de su menú.', icon: 'solar:chef-hat-bold', color: 'success', unit: 'días', tiers: DAYS, evaluate: ({ records }) => daysWith(records, (r) => r.menu) },
  { id: 'perfect', category: 'habits', title: 'Día redondo', description: 'Pasos, agua y sueño cumplidos el mismo día.', icon: 'solar:star-bold', color: 'warning', unit: 'días', tiers: [1, 10, 50], evaluate: ({ records }) => daysWith(records, (r) => (['steps', 'water', 'sleep'] as const).every((m) => reachesGoal(r, m))) },
  {
    id: 'streak', category: 'consistency', title: 'Racha de registro', description: 'Días seguidos apuntando sus hábitos.', icon: 'solar:fire-bold', color: 'error', unit: 'días seguidos', tiers: DAYS,
    evaluate: ({ client, records }) => {
      const dates = records.map((r) => r.date).filter((date) => client.state.habits?.[date]);
      const points = dates.reduce<Point[]>((list, date) => {
        const last = list.at(-1);
        return [...list, { date, value: last && addDays(last.date, 1) === date ? last.value + 1 : 1 }];
      }, []);
      const last = points.at(-1);
      // Sigue viva hasta que pasa un día entero sin apuntar nada
      return { points, now: last && daysBetween(last.date, toISO(new Date())) <= 1 ? last.value : 0 };
    },
  },
  {
    id: 'checks', category: 'consistency', title: 'Controles a tiempo', description: 'Mediciones hechas cada 15 días, con 3 de margen.', icon: 'solar:calendar-date-bold', color: 'primary', unit: 'controles', tiers: [3, 6, 12],
    evaluate: ({ client }) => {
      const dates: string[] = [];
      let last = client.state.measurements[0].date;
      client.state.measurements.forEach(({ date }) => {
        const gap = daysBetween(last, date);
        if (gap < 12) return; // medirse más a menudo no suma más
        if (gap <= 18) dates.push(date);
        last = date;
      });
      return count(dates);
    },
  },
  { id: 'photos', category: 'consistency', title: 'Diario de fotos', description: 'Días con fotos de progreso.', icon: 'solar:camera-bold', color: 'info', unit: 'días', tiers: [1, 4, 12], evaluate: ({ client }) => count([...new Set(client.photos.map((p) => p.date))].sort()) },
];

// ----------------------------------------------------------------------

export type Level = 'bronze' | 'silver' | 'gold';

export const LEVELS: Record<Level, string> = { bronze: 'Bronce', silver: 'Plata', gold: 'Oro' };

const LEVEL_ORDER: Level[] = ['bronze', 'silver', 'gold'];

export type Badge = Omit<Definition, 'tiers' | 'evaluate'> & {
  tiers: { at: number; level: Level; date: string | null }[];
  /** Último nivel conseguido */
  level: Level | null;
  /** Avance hacia el siguiente nivel, de 0 a 100. Sin él, ya está completa */
  percent: number | null;
  progress: string;
};

export type Award = { badge: Badge; level: Level; date: string };

const cache = new WeakMap<TrackedClient, Badge[]>();

/** Sin comida no cuenta la del menú */
export const clientBadges = (client: TrackedClient, food: boolean) => (food ? allBadges(client) : allBadges(client).filter((b) => b.id !== 'menu'));

function allBadges(client: TrackedClient): Badge[] {
  const saved = cache.get(client);
  if (saved) return saved;

  const context = { client, records: habitRecords(client.state, createDiet(client.state.diet)) };
  const badges = BADGES.map(({ tiers: steps, evaluate, ...badge }): Badge => {
    const { points, now, status } = evaluate(context);
    // El margen evita perder un nivel por el redondeo de los decimales
    const tiers = steps.map((at, i) => ({
      at,
      level: steps.length === 1 ? ('gold' as const) : LEVEL_ORDER[i],
      date: points.find((p) => p.value >= at - 1e-6)?.date ?? null,
    }));
    const next = tiers.find((t) => !t.date);
    const value = now ?? points.reduce((max, p) => Math.max(max, p.value), 0);
    return {
      ...badge,
      tiers,
      level: tiers.findLast((t) => t.date)?.level ?? null,
      percent: next ? Math.min(100, (value / next.at) * 100) : null,
      progress: status ?? (next ? `${num(value, Number.isInteger(value) ? 0 : badge.decimals)} de ${num(next.at)} ${next.at === 1 ? 'día' : badge.unit}` : 'Todos los niveles conseguidos'),
    };
  });
  cache.set(client, badges);
  return badges;
}

/** Niveles ganados, del más reciente al más antiguo. */
export const clientAwards = (client: TrackedClient, food: boolean): Award[] =>
  clientBadges(client, food)
    .flatMap((badge) => badge.tiers.flatMap(({ level, date }) => (date ? [{ badge, level, date }] : [])))
    .sort((a, b) => b.date.localeCompare(a.date) || LEVEL_ORDER.indexOf(b.level) - LEVEL_ORDER.indexOf(a.level));

/** Lo mismo, pero cada insignia una sola vez, con su nivel más alto. */
export const topAwards = (client: TrackedClient, food: boolean) => clientAwards(client, food).filter((a) => a.level === a.badge.level);

export const awardTitle = ({ badge, level }: Pick<Award, 'badge' | 'level'>) =>
  badge.tiers.length === 1 ? badge.title : `${badge.title} · ${LEVELS[level]}`;

export const totalLevels = (food: boolean) => BADGES.reduce((sum, b) => sum + (food || b.id !== 'menu' ? b.tiers.length : 0), 0);
