import type { Measurement } from 'src/types/progress';
import type { Notice, CoachState } from 'src/types/coach';

import { isTracked } from './coach';
import { reviewKey, reviewText, reviewTitle, pendingReviews } from './review';

// ----------------------------------------------------------------------
// Avisos guardados: uno por medición. Si la medición se corrige es otro aviso; si se borra, se va con ella.

const MAX = 200;

/** Los que van de cantidades o hablan de calorías son solo de quien lleva la comida */
export const noticesFor = (state: CoachState, food: boolean) => (food ? state.notices : state.notices.filter((n) => n.kind !== 'fix' && n.kind !== 'approve' && !n.text.includes('kcal')));

export const noticeId = (clientId: string, m: Measurement) => [clientId, m.date, m.weight, m.waist, m.neck, m.strength].join('|');

/** Pone al día los avisos guardados. Devuelve el mismo estado si no hay nada que cambiar. */
export function withNotices(state: CoachState, food: boolean): CoachState {
  const valid = new Set<string>();
  const reviewed = new Set<string>();
  state.clients.filter(isTracked).forEach((client) => {
    const { measurements } = client.state;
    measurements.forEach((m) => valid.add(noticeId(client.id, m)));
    const last = measurements[measurements.length - 1];
    if (client.state.reviewed === reviewKey(client.state, last)) reviewed.add(noticeId(client.id, last));
  });

  const pending = new Map(
    pendingReviews(state, food).map((r): [string, Notice] => {
      const id = noticeId(r.client.id, r.measurement);
      return [id, { id, clientId: r.client.id, date: r.measurement.date, kind: r.findings[0]?.kind ?? 'approve', title: reviewTitle(r), text: reviewText(r) }];
    })
  );

  const kept = state.notices
    .filter((n) => valid.has(n.id))
    .map((n) => {
      const now = pending.get(n.id) ?? (reviewed.has(n.id) && !n.reviewed ? { ...n, reviewed: true } : n);
      const same = now.title === n.title && now.text === n.text && now.kind === n.kind && now.reviewed === n.reviewed;
      return same ? n : now;
    });
  const known = new Set(kept.map((n) => n.id));
  const notices = [...[...pending.values()].filter((n) => !known.has(n.id)), ...kept].slice(0, MAX);

  const same = notices.length === state.notices.length && notices.every((n, i) => n === state.notices[i]);
  return same ? state : { ...state, notices };
}
