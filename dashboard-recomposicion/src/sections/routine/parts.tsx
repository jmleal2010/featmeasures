'use client';

import type { Phase } from 'src/types/progress';
import type { Routine, RoutineSession } from 'src/types/routine';

import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';

import { countSets, restLabel } from 'src/lib/routine';
import { PHASE_NAMES, PHASE_COLORS } from 'src/lib/projection';

import { Label } from 'src/components/label';

import { DataTable } from '../common/data-table';

// ----------------------------------------------------------------------

export const ALL_PHASES = 'Todas las fases';

export function PhaseLabel({ phase }: { phase: Phase | null }) {
  return <Label color={phase ? PHASE_COLORS[phase] : 'default'}>{phase ? PHASE_NAMES[phase] : ALL_PHASES}</Label>;
}

const sessionColor = (name: string) =>
  name.startsWith('Empuje') ? 'primary' : name.startsWith('Tirón') ? 'secondary' : name.startsWith('Pierna') ? 'warning' : 'info';

export function SessionTable({ session, day }: { session: RoutineSession; day?: string }) {
  const color = sessionColor(session.name);
  const count = session.exercises.length;
  return (
    <DataTable
      minWidth={520}
      title={day ? `${day}: ${session.name}` : session.name}
      subheader={`${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`}
      action={<Label color={color}>{countSets(session)} series</Label>}
      headCells={[
        { id: 'exercise', label: 'Ejercicio' },
        { id: 'muscle', label: 'Músculo' },
        { id: 'sets', label: 'Series × reps', align: 'right' },
        { id: 'rest', label: 'Descanso', align: 'right' },
      ]}
      rows={session.exercises.map((e) => (
        <TableRow hover key={e.id}>
          <TableCell>
            <Typography variant="subtitle2">{e.name}</Typography>
            {e.notes && <Typography variant="caption" sx={{ color: 'text.secondary' }}>{e.notes}</Typography>}
          </TableCell>
          <TableCell>{e.muscle ? <Label color={color}>{e.muscle}</Label> : '—'}</TableCell>
          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{e.sets} × {e.reps}</TableCell>
          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{e.rest === undefined ? '—' : restLabel(e.rest)}</TableCell>
        </TableRow>
      ))}
    />
  );
}

/** Resumen de una línea: sus sesiones, en orden */
export const sessionNames = (routine: Routine) => routine.sessions.map((s) => s.name).join(' · ');
