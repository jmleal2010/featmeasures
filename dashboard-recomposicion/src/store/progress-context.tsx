'use client';

import type { AppState, Measurement } from 'src/types/progress';

import { useRef, useMemo, useState, useEffect, useContext, useCallback, createContext } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';

import { planDelta } from 'src/lib/plan';
import { nextMonday } from 'src/lib/format';
import { targets, bodyFat } from 'src/lib/nutrition';

import { LoadingScreen } from 'src/components/loading-screen';

import { repository } from './repository';

// ----------------------------------------------------------------------

const START = '2026-12-22';

export const INITIAL_STATE: AppState = {
  version: 1,
  profile: {
    sex: 'h',
    height: 185,
    age: 36,
    activity: 1.55,
    trainingDays: 6,
    deficit: 0.15,
    surplus: 200,
    proteinPerKg: 2,
    targetBodyFat: 15,
    goalLeanMin: 100,
    goalLeanMax: 105,
    leanGainPerYear: 1.5,
  },
  phase: 'deficit',
  phaseStart: START,
  planStart: nextMonday(START),
  adjustment: 0,
  appliedDecisions: [],
  measurements: [
    { date: START, weight: 108, waist: 97, neck: 47, strength: 'same', notes: 'Medición inicial' },
  ],
  doneMeals: {},
};

type Updater = (state: AppState) => AppState;
type ContextValue = { state: AppState; update: (fn: Updater) => void };

const ProgressContext = createContext<ContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState('');
  const canSave = useRef(false);

  useEffect(() => {
    repository
      .load()
      .then((saved) => {
        canSave.current = true;
        setState(saved ?? INITIAL_STATE);
      })
      .catch(() => {
        // No se sobrescribe lo guardado: podría recuperarse a mano
        setError('No he podido leer tus datos guardados. Los cambios de esta sesión no se guardarán.');
        setState(INITIAL_STATE);
      });
  }, []);

  useEffect(() => {
    if (!state || !canSave.current) return;
    repository
      .save(state)
      .catch(() => setError('No se han podido guardar los cambios. Descarga una copia en Archivos.'));
  }, [state]);

  const update = useCallback((fn: Updater) => setState((prev) => (prev ? fn(prev) : prev)), []);
  const value = useMemo(() => (state ? { state, update } : null), [state, update]);

  if (!value) return <LoadingScreen />;

  return (
    <ProgressContext.Provider value={value}>
      {error && (
        <Box sx={{ position: 'fixed', bottom: 16, left: 16, right: 16, zIndex: 2000 }}>
          <Alert severity="error" variant="filled">
            {error}
          </Alert>
        </Box>
      )}
      {children}
    </ProgressContext.Provider>
  );
}

// ----------------------------------------------------------------------

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('useProgress debe usarse dentro de ProgressProvider');
  const { state, update } = context;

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
    return {
      history,
      first,
      latest,
      target,
      menuDelta: planDelta(target.training),
    };
  }, [state]);

  return { state, update, ...derived };
}
