'use client';

import type { AlertProps } from '@mui/material/Alert';

import Alert from '@mui/material/Alert';

import { menuWeight } from 'src/lib/review';
import { num, signed } from 'src/lib/format';
import { PHASE_NAMES } from 'src/lib/projection';
import { dayDelta, trainsOn } from 'src/lib/plan';
import { kcal, sumMacros } from 'src/lib/nutrition';
import { useProgress } from 'src/store/progress-context';

const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

/** Avisa de que las cantidades ya no son las del plan base. */
export function AdaptedNotice({ sx }: Pick<AlertProps, 'sx'>) {
  const { state, diet, target, menuDelta } = useProgress();
  // Media de la primera semana frente al objetivo: el menú base tiene un mínimo y un máximo
  const offered = average(diet.weeks[0].map((d, i) => kcal(sumMacros(diet.adaptMeals(d.meals, dayDelta(target, d.rest, !trainsOn(state, i)), d.delta).map(diet.mealMacros)))));
  const gap = offered - target.average;
  const changes = [
    `${signed(menuDelta.p, 0)} g de proteína`,
    `${signed(menuDelta.c, 0)} g de carbohidratos`,
    `${signed(menuDelta.f, 0)} g de grasas`,
  ];
  if (Math.abs(gap) > 200) {
    return (
      <Alert severity="warning" sx={sx}>
        El menú no se ajusta del todo a este cliente: da unas {num(offered)} kcal de media y su objetivo son {num(target.average)}. Conviene {gap > 0 ? 'quitar un extra o reducir raciones' : 'añadir un extra'} en el menú semanal.
      </Alert>
    );
  }
  if ([menuDelta.p, menuDelta.c, menuDelta.f].every((v) => Math.abs(v) < 1)) return null;
  return (
    <Alert severity="info" sx={sx}>
      Cantidades calculadas para {num(menuWeight(state), 1)} kg en {PHASE_NAMES[state.phase].toLowerCase()}. Frente al plan base, al día: {changes.join(', ')} ({signed(kcal(menuDelta), 0)} kcal).
    </Alert>
  );
}
