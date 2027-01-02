'use client';

import type { DayTarget } from 'src/lib/nutrition';

import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import ListItemText from '@mui/material/ListItemText';

import { num } from 'src/lib/format';
import { planDelta } from 'src/lib/plan';
import { mealTargets } from 'src/lib/nutrition';
import { useProgress } from 'src/store/progress-context';

import { MacroLabels } from './widgets';
import { DataTable } from './data-table';

type Props = {
  title: string;
  target: DayTarget;
  type: 'training' | 'rest';
  /** Objetivo del día de entreno: es el que fija las cantidades de los bloques */
  training: DayTarget;
};

const EXAMPLES = {
  training: ['B1', 'B3', 'EX', 'EX', 'B4'],
  rest: ['B1', 'B3', null, null, 'B5'],
};

export function TargetTable({ title, target, type, training }: Props) {
  const { diet } = useProgress();
  const delta = planDelta(training);
  const example = (index: number) => {
    const id = EXAMPLES[type][index];
    if (!id) return 'Solo la proteína de la comida extra';
    const dish = diet.exampleDish(id, delta).map(diet.portionLabel).join(' + ');
    return dish ? `Por ejemplo: ${dish}` : '';
  };

  return (
    <DataTable
      title={title}
      subheader={`${num(target.kcal)} kcal repartidas en 5 comidas`}
      minWidth={640}
      headCells={[
        { id: 'meal', label: 'Comida' },
        { id: 'p', label: 'Proteína', align: 'right' },
        { id: 'c', label: 'Carbos', align: 'right' },
        { id: 'f', label: 'Grasas', align: 'right' },
        { id: 'k', label: 'Kcal', align: 'right' },
      ]}
      rows={mealTargets(target, type).map((meal, index) => (
        <TableRow hover key={meal.name}>
          <TableCell>
            <ListItemText
              primary={`${meal.name} · ${meal.block}`}
              secondary={example(index)}
              slotProps={{ primary: { sx: { typography: 'subtitle2' } }, secondary: { sx: { typography: 'caption' } } }}
            />
          </TableCell>
          <TableCell align="right" sx={{ typography: 'subtitle2' }}>{num(meal.p)} g</TableCell>
          <TableCell align="right">{num(meal.c)} g</TableCell>
          <TableCell align="right">{num(meal.f)} g</TableCell>
          <TableCell align="right">{num(meal.kcal)}</TableCell>
        </TableRow>
      ))}
      totalRow={
        <TableRow>
          <TableCell sx={{ typography: 'subtitle2' }}>Total del día</TableCell>
          <TableCell colSpan={4} align="right" sx={{ '& > div': { justifyContent: 'flex-end' } }}>
            <MacroLabels macros={target} />
          </TableCell>
        </TableRow>
      }
    />
  );
}
