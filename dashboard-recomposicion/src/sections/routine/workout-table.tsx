'use client';

import type { Workout, LoggedExercise } from 'src/types/routine';

import { useState } from 'react';

import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { fDate } from 'src/lib/format';
import { removeWorkout } from 'src/lib/workouts';
import { useProgress } from 'src/store/progress-context';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { kg } from './next-weight';
import { WorkoutDialog } from './workout-dialog';
import { DataTable } from '../common/data-table';

// ----------------------------------------------------------------------

/** «Press banca: 80 kg × 8, 8, 6+9» */
function summary({ name, sets }: LoggedExercise) {
  const work = sets.filter((s) => s.type !== 'warmup');
  const parts: { weight?: number; reps: string[] }[] = [];
  work.forEach((s) => {
    const reps = s.extraReps ? `${s.reps}+${s.extraReps}` : String(s.reps);
    if (parts.length && parts[parts.length - 1].weight === s.weight) parts[parts.length - 1].reps.push(reps);
    else parts.push({ weight: s.weight, reps: [reps] });
  });
  return `${name}: ${parts.map((p) => `${p.weight ? `${kg(p.weight)} × ` : ''}${p.reps.join(', ')}`).join(' · ') || 'solo calentamiento'}`;
}

/** Entrenos registrados del cliente, del más reciente al más antiguo */
export function WorkoutTable() {
  const { state, update } = useProgress();
  const [editing, setEditing] = useState<Workout | null>(null);
  const [deleting, setDeleting] = useState<Workout | null>(null);
  return (
    <>
      <DataTable
        paginate
        title="Sesiones registradas"
        subheader="De aquí salen los próximos pesos"
        emptyText="Registra una sesión y aparecerá aquí"
        minWidth={640}
        headCells={[
          { id: 'date', label: 'Fecha' },
          { id: 'session', label: 'Sesión' },
          { id: 'sets', label: 'Lo que hizo' },
          { id: 'actions', label: '', width: 104 },
        ]}
        rows={[...(state.workouts ?? [])].reverse().map((w) => (
          <TableRow hover key={w.id}>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>{fDate(w.date)}</TableCell>
            <TableCell>
              <Typography variant="subtitle2">{w.name}</Typography>
              {w.deload && <Label>Descarga</Label>}
            </TableCell>
            <TableCell>{w.exercises.map((e) => <Typography key={e.exerciseId} variant="body2">{summary(e)}</Typography>)}</TableCell>
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
              <Tooltip title="Editar"><IconButton aria-label={`Editar ${w.name} del ${fDate(w.date)}`} onClick={() => setEditing(w)}><Iconify icon="solar:pen-bold" /></IconButton></Tooltip>
              <Tooltip title="Borrar"><IconButton color="error" aria-label={`Borrar ${w.name} del ${fDate(w.date)}`} onClick={() => setDeleting(w)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton></Tooltip>
            </TableCell>
          </TableRow>
        ))}
      />
      <WorkoutDialog edit={editing ?? undefined} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Borrar sesión"
        content={`Se borrará ${deleting?.name} del ${deleting ? fDate(deleting.date) : ''} y los próximos pesos se calcularán sin ella. No se puede deshacer.`}
        action={
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              if (deleting) update((prev) => removeWorkout(prev, deleting.id));
              setDeleting(null);
              toast.success('Sesión borrada');
            }}
          >
            Borrar
          </Button>
        }
      />
    </>
  );
}
