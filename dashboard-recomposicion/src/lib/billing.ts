import type { Client, Payment, CoachState, Subscription } from 'src/types/coach';

import dayjs from 'dayjs';

// Cuentas del negocio y cobros que se repiten. No depende del resto del panel: se prueba con `npm test`.

const isoToday = () => dayjs().format('YYYY-MM-DD');

const DAYS_TO_PAY = 5;

export type PaymentStatus = 'paid' | 'pending' | 'overdue';

export const paymentStatus = (p: Payment, today = isoToday()): PaymentStatus =>
  p.paidAt ? 'paid' : dayjs(today).diff(p.date, 'day') > DAYS_TO_PAY ? 'overdue' : 'pending';

export const sumPayments = (list: Payment[]) => list.reduce((total, p) => total + p.amount, 0);

/** Las cifras de Panel y Facturación. Cuentan todos los cobros, esté como esté el cliente: ponerlo en pausa no borra lo que pagó ni lo que debe. */
export function accounts({ clients, payments }: Pick<CoachState, 'clients' | 'payments'>, today = isoToday()) {
  const total = (status: PaymentStatus) => sumPayments(payments.filter((p) => paymentStatus(p, today) === status));
  const active = new Set(clients.filter((c) => c.status === 'active').map((c) => c.id));
  return {
    billed: sumPayments(payments),
    paid: total('paid'),
    pending: total('pending'),
    overdue: total('overdue'),
    /** Lo que deben quienes ya no están activos. Va incluido en lo pendiente y lo vencido. */
    inactiveDebt: payments.filter((p) => !p.paidAt && !active.has(p.clientId)),
  };
}

export const incomeOfMonth = (payments: Payment[], month: string) =>
  sumPayments(payments.filter((p) => p.paidAt?.startsWith(month)));

// ----------------------------------------------------------------------
// Cobros que se repiten. Nunca se anotan solos: se calcula cuándo toca y lo anota el profesional.

/** Fechas de los cobros que siguen al primero, hasta que termina el plan. Se cuentan desde el inicio para que el 31 no se quede en 28. */
export function chargeDates({ start, recurrence, weeks }: Pick<Subscription, 'start' | 'recurrence' | 'weeks'>) {
  const dates: string[] = [];
  if (!recurrence) return dates;
  const end = dayjs(start).add(weeks, 'week');
  for (let date = dayjs(start).add(recurrence, 'month'); date.isBefore(end); date = dayjs(start).add(recurrence * (dates.length + 1), 'month')) {
    dates.push(date.format('YYYY-MM-DD'));
  }
  return dates;
}

/**
 * El cobro que toca o, si va al día, el siguiente. Solo uno: si hay varias fechas sin anotar, la última
 * que ha llegado, porque las anteriores pudieron cobrarse aparte y no se sabe si son deuda.
 */
export function nextCharge(client: Client, payments: Payment[], today = isoToday()) {
  const { plan } = client;
  if (client.status !== 'active' || !plan || plan.price <= 0) return null;
  if (!dayjs(today).isBefore(dayjs(plan.start).add(plan.weeks, 'week'))) return null;
  const last = payments.filter((p) => p.clientId === client.id && p.planId === plan.planId).map((p) => p.date).sort().at(-1) ?? null;
  // El primero, el del inicio, ya se anota al contratar
  const left = chargeDates(plan).filter((d) => !last || d > last);
  const date = left.findLast((d) => d <= today) ?? left[0];
  return date ? { date, last, plan, due: date <= today } : null;
}

/** Anota el cobro de esa fecha, sin cobrar. Si ya está anotado no hace nada, así que pulsar dos veces no lo duplica. */
export function addCharge(state: CoachState, clientId: string, date: string, today = isoToday()): CoachState {
  const client = state.clients.find((c) => c.id === clientId);
  const next = client && nextCharge(client, state.payments, today);
  if (!next?.due || next.date !== date) return state;
  const { planId, name, price } = next.plan;
  return { ...state, payments: [...state.payments, { id: crypto.randomUUID(), clientId, planId, concept: `Plan ${name}`, amount: price, date, paidAt: null }] };
}
