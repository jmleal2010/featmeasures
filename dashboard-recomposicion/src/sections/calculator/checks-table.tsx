'use client';

import type { targets } from 'src/lib/nutrition';
import type { Phase, Profile } from 'src/types/progress';

import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import ListItemText from '@mui/material/ListItemText';

import { num, signed } from 'src/lib/format';

import { Label } from 'src/components/label';

import { DataTable } from '../common/data-table';

// ----------------------------------------------------------------------

type Props = {
  profile: Profile;
  weight: number;
  lean: number | null;
  phase: Phase;
  result: ReturnType<typeof targets>;
};

type Check = { name: string; source: string; value: number; min: number; max: number; unit: string; decimals: number; signed?: boolean };

export function ChecksTable({ profile, weight, lean, phase, result }: Props) {
  const day = result.training;
  const rate = (result.weeklyChange / weight) * 100;
  const deficit = phase === 'deficit';

  const checks: Check[] = [
    deficit && lean !== null
      ? { name: 'Proteína por kg de masa magra', source: 'Helms, 2014', value: day.p / lean, min: 2.3, max: 3.1, unit: 'g/kg', decimals: 1 }
      : { name: 'Proteína por kg de peso', source: 'Iraki, 2019', value: day.p / weight, min: 1.6, max: 2.2, unit: 'g/kg', decimals: 1 },
    deficit
      ? { name: 'Grasas sobre el total', source: 'Helms, 2014', value: ((day.f * 9) / day.kcal) * 100, min: 15, max: 30, unit: '%', decimals: 0 }
      : { name: 'Grasas por kg de peso', source: 'Iraki, 2019', value: day.f / weight, min: 0.5, max: 1.5, unit: 'g/kg', decimals: 1 },
  ];
  if (deficit) {
    checks.push({ name: 'Peso que pierdes por semana', source: 'Helms, 2014', value: -rate, min: 0.5, max: 1, unit: '%', decimals: 1 });
  }
  if (phase === 'surplus') {
    checks.push(
      { name: 'Carbohidratos por kg de peso', source: 'Iraki, 2019', value: day.c / weight, min: 3, max: 5, unit: 'g/kg', decimals: 1 },
      { name: 'Superávit, nivel avanzado', source: 'Iraki, 2019', value: (result.average / result.tdee - 1) * 100, min: 5, max: 10, unit: '%', decimals: 0, signed: true }
    );
  }

  return (
    <DataTable
      title="Comprobación con los estudios"
      subheader={`Sus números frente a lo recomendado${profile.trainingDays < 7 ? '. Macros del día de entreno' : ''}`}
      headCells={[
        { id: 'name', label: 'Dato' },
        { id: 'value', label: 'Tú', align: 'right' },
        { id: 'range', label: 'Recomendado', align: 'right' },
        { id: 'status', label: 'Resultado', align: 'right' },
      ]}
      rows={checks.map((c) => {
        // Se compara lo que se ve en pantalla
        const shown = Number(c.value.toFixed(c.decimals));
        const status = shown < c.min ? 'Por debajo' : shown > c.max ? 'Por encima' : 'En rango';
        const d = c.min % 1 || c.max % 1 ? 1 : 0;
        return (
          <TableRow hover key={c.name}>
            <TableCell>
              <ListItemText primary={c.name} secondary={c.source} slotProps={{ primary: { sx: { typography: 'subtitle2' } }, secondary: { sx: { typography: 'caption' } } }} />
            </TableCell>
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{c.signed ? signed(c.value, c.decimals) : num(c.value, c.decimals)} {c.unit}</TableCell>
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{num(c.min, d)}–{num(c.max, d)} {c.unit}</TableCell>
            <TableCell align="right"><Label color={status === 'En rango' ? 'success' : 'warning'}>{status}</Label></TableCell>
          </TableRow>
        );
      })}
    />
  );
}
