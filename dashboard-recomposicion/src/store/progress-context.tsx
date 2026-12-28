'use client';

import type { CustomDiet } from 'src/types/plan';
import type { TrackedClient } from 'src/types/coach';
import type { AppState, Measurement } from 'src/types/progress';

import { useMemo, useContext, useCallback, createContext } from 'react';

import { planDelta, createDiet } from 'src/lib/plan';
import { targets, bodyFat } from 'src/lib/nutrition';
import { isTracked, logChanges } from 'src/lib/coach';

import { useCoach } from './coach-context';

// ----------------------------------------------------------------------

const ClientContext = createContext<TrackedClient | null>(null);

/** Todo lo que cuelga de aquí trabaja con los datos de este cliente. */
export function ProgressProvider({ client, children }: { client: TrackedClient; children: React.ReactNode }) {
  return <ClientContext.Provider value={client}>{children}</ClientContext.Provider>;
}

export const useCurrentClient = () => useContext(ClientContext);

export function useProgress() {
  const client = useContext(ClientContext);
  if (!client) throw new Error('useProgress debe usarse dentro de ProgressProvider');
  const { updateClient } = useCoach();
  const { id, state } = client;

  const update = useCallback(
    (fn: (state: AppState) => AppState) => updateClient(id, (c) => (isTracked(c) ? logChanges(c, fn(c.state)) : c)),
    [id, updateClient]
  );

  const updateDiet = useCallback(
    (fn: (diet: CustomDiet) => CustomDiet) => update((s) => ({ ...s, diet: fn(s.diet ?? {}) })),
    [update]
  );
  const diet = useMemo(() => createDiet(state.diet), [state.diet]);

  const derived = useMemo(() => {
    const { profile, phase, adjustment, measurements } = state;
    const composition = (m: Measurement) => {
      const fat = bodyFat(profile, m.waist, m.neck);
      return { fat, lean: fat === null ? null : m.weight * (1 - fat / 100) };
    };
    const history = measurements.map((m) => ({ ...m, ...composition(m) }));
    const first = history[0];
    const latest = history[history.length - 1];
    const target = targets(profile, latest.weight, phase, adjustment);
    return { history, first, latest, target, menuDelta: planDelta(target.training) };
  }, [state]);

  return { client, state, update, diet, updateDiet, ...derived };
}
