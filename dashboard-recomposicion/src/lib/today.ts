import type { Client, CoachState } from 'src/types/coach';

import { fCurrency } from 'src/utils/format-number';

import { fDate } from './format';
import { reviewText, reviewTitle, pendingReviews } from './review';
import { isActive, todayISO, checkStatus, sumPayments, planProgress, paymentStatus } from './coach';

export type Task = { client: Client; kind: 'review' | 'measurement' | 'payment' | 'plan'; title: string; text: string };

/** Con menos margen que este, el plan que se acaba ya es cosa de hoy */
const PLAN_DAYS = 7;

/** A quién atender, por orden: primero lo que espera una decisión y al final lo que es solo de cuentas */
export function todayTasks(state: CoachState, food: boolean, today = todayISO()): Task[] {
  const active = state.clients.filter(isActive);
  const reviews = pendingReviews(state, food).map((r): Task => ({ client: r.client, kind: 'review', title: reviewTitle(r), text: reviewText(r) }));
  const late = active
    .map((client) => ({ client, check: checkStatus(client, today) }))
    .filter(({ check }) => check.days <= 0)
    .sort((a, b) => a.check.days - b.check.days)
    .map(({ client, check }): Task => ({
      client,
      kind: 'measurement',
      title: check.days ? 'Medición atrasada' : 'Le toca medirse hoy',
      text: check.days ? `Le tocaba el ${fDate(check.date)}: lleva ${check.label.replace(' d ', check.days === -1 ? ' día ' : ' días ')}.` : 'Han pasado 15 días desde la última.',
    }));
  const plans = active.flatMap((client): Task[] => {
    const progress = planProgress(client, today);
    if (!progress) return [];
    const left = Math.round((Date.parse(progress.end) - Date.parse(today)) / 86400000);
    if (left > PLAN_DAYS) return [];
    return [{ client, kind: 'plan', title: left > 0 ? 'Se le acaba el plan' : 'Su plan ha terminado', text: `${client.plan!.name}, hasta el ${fDate(progress.end)}..` }];
  });
  const payments = state.clients.flatMap((client): Task[] => {
    const overdue = state.payments.filter((p) => p.clientId === client.id && paymentStatus(p, today) === 'overdue');
    return overdue.length ? [{ client, kind: 'payment', title: 'Cobro vencido', text: `Te debe ${fCurrency(sumPayments(overdue))}.` }] : [];
  });
  return [...reviews, ...late, ...plans, ...payments];
}
