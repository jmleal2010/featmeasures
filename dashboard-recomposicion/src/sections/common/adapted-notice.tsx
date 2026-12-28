'use client';

import type { AlertProps } from '@mui/material/Alert';

import Alert from '@mui/material/Alert';

import { kcal } from 'src/lib/nutrition';
import { num, signed } from 'src/lib/format';
import { PHASE_NAMES } from 'src/lib/projection';
import { useProgress } from 'src/store/progress-context';

/** Avisa de que las cantidades ya no son las del PDF. */
export function AdaptedNotice({ sx }: Pick<AlertProps, 'sx'>) {
  const { state, latest, menuDelta } = useProgress();
  const changes = [
    `${signed(menuDelta.p, 0)} g de proteína`,
    `${signed(menuDelta.c, 0)} g de carbohidratos`,
    `${signed(menuDelta.f, 0)} g de grasas`,
  ];
  if ([menuDelta.p, menuDelta.c, menuDelta.f].every((v) => Math.abs(v) < 1)) return null;
  return (
    <Alert severity="info" sx={sx}>
      Cantidades recalculadas para {num(latest.weight, 1)} kg en {PHASE_NAMES[state.phase].toLowerCase()}. Frente al PDF, al día: {changes.join(', ')} ({signed(kcal(menuDelta), 0)} kcal).
    </Alert>
  );
}
