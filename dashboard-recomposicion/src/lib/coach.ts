import type { AppState } from 'src/types/progress';
import type { LabelColor } from 'src/components/label';
import type { Plan, Client, Payment, EventType, CoachState, Recurrence, ClientStatus, Subscription, TrackedClient } from 'src/types/coach';

import dayjs from 'dayjs';

import { bodyFat } from './nutrition';
import { changeGoals } from './habits';
import { activeRoutine } from './routine';
import { PHASE_NAMES } from './projection';
import { syncLog, syncMeasurements } from './measurements';
import { num, toISO, addDays, daysBetween } from './format';

export const newId = () => crypto.randomUUID();
export const todayISO = () => toISO(new Date());

// ----------------------------------------------------------------------
// Estado

export const STATUS: Record<ClientStatus, { label: string; color: LabelColor }> = {
  pending: { label: 'Pendiente', color: 'warning' },
  active: { label: 'Activo', color: 'success' },
  paused: { label: 'En pausa', color: 'default' },
};

export const isTracked = (client: Client): client is TrackedClient => !!client.state;
export const isActive = (client: Client): client is TrackedClient => client.status === 'active' && isTracked(client);

/** Las cuentas del negocio salen solo de los clientes activos. */
export function activePayments(state: CoachState) {
  const active = new Set(state.clients.filter(isActive).map((c) => c.id));
  return state.payments.filter((p) => active.has(p.clientId));
}

// ----------------------------------------------------------------------
// Mediciones

const CHECK_DAYS = 15;

export const lastMeasurement = (client: TrackedClient) =>
  client.state.measurements[client.state.measurements.length - 1];

export function composition(state: AppState, index = state.measurements.length - 1) {
  const m = state.measurements[index];
  const fat = bodyFat(state.profile, m.waist, m.neck);
  return { fat, lean: fat === null ? null : m.weight * (1 - fat / 100) };
}

/** Días hasta el próximo control quincenal. Negativo si va con retraso. */
export function checkStatus(client: TrackedClient, today = todayISO()) {
  const date = addDays(lastMeasurement(client).date, CHECK_DAYS);
  const days = daysBetween(today, date);
  const label = days < 0 ? `${-days} d de retraso` : days === 0 ? 'Hoy' : `En ${days} d`;
  const color: LabelColor = days < 0 ? 'error' : days <= 3 ? 'warning' : 'success';
  return { date, days, label, color };
}

/** Últimas mediciones de todos los clientes, con el cambio desde la anterior. */
export const latestMeasurements = (clients: TrackedClient[]) =>
  clients
    .map((client) => {
      const list = client.state.measurements;
      const last = list.length - 1;
      return {
        client,
        measurement: list[last],
        ...composition(client.state, last),
        change: last ? list[last].weight - list[last - 1].weight : null,
        waistChange: last ? list[last].waist - list[last - 1].waist : null,
      };
    })
    .sort((a, b) => b.measurement.date.localeCompare(a.measurement.date));

// ----------------------------------------------------------------------
// Cobros

const DAYS_TO_PAY = 5;

export type PaymentStatus = 'paid' | 'pending' | 'overdue';

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; color: 'success' | 'warning' | 'error' }> = {
  paid: { label: 'Cobrado', color: 'success' },
  pending: { label: 'Pendiente', color: 'warning' },
  overdue: { label: 'Vencido', color: 'error' },
};

export const paymentStatus = (p: Payment, today = todayISO()): PaymentStatus =>
  p.paidAt ? 'paid' : daysBetween(p.date, today) > DAYS_TO_PAY ? 'overdue' : 'pending';

export const sumPayments = (list: Payment[]) => list.reduce((total, p) => total + p.amount, 0);

export const incomeOfMonth = (payments: Payment[], month: string) =>
  sumPayments(payments.filter((p) => p.paidAt?.startsWith(month)));

export const lastMonths = (count: number, today = todayISO()) =>
  Array.from({ length: count }, (_, i) =>
    dayjs(today).startOf('month').subtract(count - 1 - i, 'month').format('YYYY-MM')
  );

export const monthLabel = (month: string) => dayjs(`${month}-01`).format('MMM YY');

// ----------------------------------------------------------------------
// Planes y suscripciones

export const RECURRENCE: Record<Recurrence, string> = {
  0: 'Pago único',
  1: 'Cada mes',
  3: 'Cada 3 meses',
  6: 'Cada 6 meses',
  12: 'Cada año',
};

export const NO_PLAN = 'Sin plan';

export const weeksLabel = (weeks: number) => (weeks === 1 ? '1 semana' : `${weeks} semanas`);

/** Quién tiene un plan, esté activo o no. */
export const planHolders = (state: CoachState, plan: Plan) => state.clients.filter((c) => c.plan?.planId === plan.id);

/** Color del plan contratado. Sin plan, ninguno. */
export const planColor = (state: CoachState, client?: Client | null) =>
  state.plans.find((p) => p.id === client?.plan?.planId)?.color ?? null;

export const subscribers = (state: CoachState, plan: Plan) => state.clients.filter((c) => isActive(c) && c.plan?.planId === plan.id);

/** Cobro de la última vez que se contrató el plan actual */
export const planPayment = (state: CoachState, client: Client) =>
  state.payments.findLast((p) => p.clientId === client.id && p.planId === client.plan?.planId) ?? null;

/** Contratar un plan: guarda sus condiciones y crea un único cobro. Un pendiente pasa a estar activo. */
export function contractPlan(state: CoachState, clientId: string, plan: Plan, start: string, paid: boolean): CoachState {
  const { id: planId, name, price, recurrence, weeks } = plan;
  const subscription: Subscription = { planId, name, price, recurrence, weeks, start };
  const payment: Payment = {
    id: newId(),
    clientId,
    planId,
    concept: `Plan ${name}`,
    amount: price,
    date: start,
    paidAt: paid ? todayISO() : null,
  };
  return {
    ...state,
    clients: state.clients.map((c) => (c.id === clientId ? withLog({ ...c, plan: subscription, interest: null, status: c.status === 'pending' ? 'active' : c.status }, `Plan contratado: ${name}`) : c)),
    payments: price > 0 ? [...state.payments, payment] : state.payments,
  };
}

// ----------------------------------------------------------------------
// Previsión, con los clientes pendientes

export const fullMonth = (month: string) => dayjs(`${month}-01`).format('MMMM [de] YYYY');

/** El mes actual y los 12 siguientes. Si `current` ya pasó, sigue en la lista. */
export function startMonths(current?: string) {
  const list = Array.from({ length: 13 }, (_, i) => dayjs().startOf('month').add(i, 'month').format('YYYY-MM'));
  return current && !list.includes(current) ? [current, ...list] : list;
}

/** Puede no haber: aún no lo ha decidido o el plan se ha borrado */
export const interestPlan = (state: CoachState, client: Client) =>
  state.plans.find((p) => p.id === client.interest?.planId) ?? null;

/** Lo que entraría cada mes si los pendientes contratan. Los meses que ya han pasado no cuentan. */
export function forecast(state: CoachState, today = todayISO()) {
  const pending = state.clients.filter((c) => c.status === 'pending' && c.interest && c.interest.month >= today.slice(0, 7));
  return [...new Set(pending.map((c) => c.interest!.month))].sort().map((month) => {
    const clients = pending.filter((c) => c.interest!.month === month);
    return { month, clients, amount: clients.reduce((sum, c) => sum + (interestPlan(state, c)?.price ?? 0), 0) };
  });
}

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

/** `measurement`: fecha de la medición a la que se refiere, si es de una */
export const withLog = (client: Client, text: string, measurement?: string): Client => ({
  ...client,
  log: [...client.log, { date: dayjs().format('YYYY-MM-DDTHH:mm:ss'), text, measurement }],
});

export function planProgress(client: Client, today = todayISO()) {
  if (!client.plan) return null;
  const { start, weeks } = client.plan;
  const elapsed = daysBetween(start, today);
  return {
    end: addDays(start, weeks * 7),
    week: Math.min(weeks, Math.max(1, Math.floor(elapsed / 7) + 1)),
    percent: Math.min(100, Math.max(0, (elapsed / (weeks * 7)) * 100)),
    finished: elapsed >= weeks * 7,
  };
}

/** Lo que se suele retocar varias veces seguidas se anota una vez al día */
const logOnce = (client: Client, text: string) =>
  client.log.some((l) => l.text === text && l.date.startsWith(todayISO())) ? client : withLog(client, text);

/** Una medición nueva no cambia las cantidades: se quedan con el peso que ya tenían hasta que se aprueben otras. */
function keepMenu(prev: AppState, next: AppState): AppState {
  // Con una sola medición, cambiarla es corregir el punto de partida
  if (next.menu || prev.measurements === next.measurements || Math.max(prev.measurements.length, next.measurements.length) < 2) return next;
  const { date, weight } = prev.measurements[prev.measurements.length - 1];
  return { ...next, menu: { date, weight, measured: weight } };
}

/** Anota en el historial los cambios importantes que se hacen desde las pantallas del cliente. */
export function logChanges(client: TrackedClient, changed: AppState): Client {
  const prev = client.state;
  const next = syncMeasurements(prev, keepMenu(prev, changed));
  // Si el ajuste se cambia aparte, ya no hay uno anterior al que volver
  if (next.menu && next.menu === prev.menu && next.adjustment !== prev.adjustment) next.menu = { ...next.menu, before: undefined };
  const { date: reviewedDate } = next.measurements[next.measurements.length - 1];
  const { targetBodyFat: fat, goalLeanMin: lean } = next.profile;
  const newTargets = fat !== prev.profile.targetBodyFat || lean !== prev.profile.goalLeanMin;
  let result: Client = { ...client, log: prev.measurements === next.measurements ? client.log : syncLog(client.log, prev, next), state: newTargets ? { ...next, goals: changeGoals(prev, { fat, lean }) } : next };
  if (prev.goals !== next.goals) result = logOnce(result, 'Metas actualizadas');
  if (prev.phase !== next.phase) result = withLog(result, `Cambio de fase a ${PHASE_NAMES[next.phase].toLowerCase()}`);
  if (prev.adjustment !== next.adjustment) {
    const diff = next.adjustment - prev.adjustment;
    result = withLog(result, `Ajuste de calorías: ${diff > 0 ? '+' : '−'}${Math.abs(diff)} kcal al día`);
  }
  if (next.menu && next.menu.weight !== (prev.menu?.weight ?? prev.measurements[prev.measurements.length - 1].weight)) {
    result = withLog(result, `Cantidades aprobadas para ${num(next.menu.weight, 1)} kg`, reviewedDate);
  } else if (next.reviewed && prev.reviewed !== next.reviewed && prev.adjustment === next.adjustment) {
    result = withLog(result, 'Medición revisada: cantidades sin cambios', reviewedDate);
  }
  if (prev.nutrientGoals !== next.nutrientGoals) result = logOnce(result, 'Objetivos de micronutrientes actualizados');
  if (prev.autoMenu !== next.autoMenu) result = logOnce(result, 'Modo de actualización de cantidades cambiado');
  const rest = ({ profile }: AppState) => JSON.stringify({ ...profile, trainingDays: 0 });
  if (rest(prev) !== rest(next)) result = logOnce(result, 'Perfil y objetivos actualizados');
  if (String(prev.routineDays) !== String(next.routineDays)) result = logOnce(result, 'Días de entreno actualizados');
  if (prev.activeRoutine !== next.activeRoutine) result = withLog(result, `Rutina en uso: ${activeRoutine(next).name}`);
  else if (prev.routines !== next.routines) result = logOnce(result, 'Rutinas actualizadas');
  if (prev.progression !== next.progression) result = logOnce(result, 'Progresión de pesos actualizada');
  if (prev.diet !== next.diet) result = logOnce(result, 'Comidas personalizadas');
  return result;
}

// ----------------------------------------------------------------------
// Agenda

export const EVENT_TYPES: Record<EventType, string> = {
  review: 'Revisión',
  measurement: 'Medición',
  training: 'Entrenamiento',
  call: 'Llamada',
  other: 'Otro',
};

export const upcomingEvents = (state: CoachState, now = dayjs()) =>
  state.events
    .filter((e) => (e.allDay ? e.start.slice(0, 10) >= now.format('YYYY-MM-DD') : dayjs(e.end ?? e.start).isAfter(now)))
    .sort((a, b) => a.start.localeCompare(b.start));

export const eventWhen = (event: { start: string; allDay: boolean }) =>
  dayjs(event.start).format(event.allDay ? 'ddd D MMM' : 'ddd D MMM · HH:mm');
