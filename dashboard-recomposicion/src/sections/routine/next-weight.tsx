'use client';

import type { Exercise } from 'src/types/routine';
import type { NextWeight } from 'src/lib/workouts';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useProgress } from 'src/store/progress-context';
import { setWeight, nextWeight, progressionOf } from 'src/lib/workouts';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { NumberInput } from 'src/components/number-input';

// ----------------------------------------------------------------------

export const kg = (value: number) => `${value.toLocaleString('es-ES', { maximumFractionDigits: 2 })} kg`;

export const nextLabel = (next: NextWeight | null) => next && (next.weight ? kg(next.weight) : next.reps ? `${next.reps} reps` : null);

const COLORS = { up: 'success', same: 'default', down: 'warning' } as const;

export function NextWeightCell({ exercise }: { exercise: Exercise }) {
  const { state } = useProgress();
  const [open, setOpen] = useState(false);
  const next = nextWeight(state, exercise);
  return (
    <TableCell align="right">
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
        {nextLabel(next) ? <Label color={next!.manual ? 'info' : COLORS[next!.change]}>{nextLabel(next)}</Label> : '—'}
        <IconButton size="small" aria-label={`Cambiar el próximo peso de ${exercise.name}`} onClick={() => setOpen(true)}><Iconify width={16} icon="solar:pen-bold" /></IconButton>
      </Box>
      <Typography variant="caption" component="p" sx={{ color: 'text.secondary' }}>{next?.reason ?? 'Sin registros'}</Typography>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        {open && <WeightForm exercise={exercise} next={next} onClose={() => setOpen(false)} />}
      </Dialog>
    </TableCell>
  );
}

function WeightForm({ exercise, next, onClose }: { exercise: Exercise; next: NextWeight | null; onClose: () => void }) {
  const { state, update } = useProgress();
  const [weight, setValue] = useState(next?.weight ?? null);
  const ok = weight !== null && weight > 0 && weight <= 1000;
  const save = (value: number | null) => {
    update((prev) => setWeight(prev, exercise, value));
    toast.success(value === null ? 'Vuelve al peso calculado' : 'Peso guardado');
    onClose();
  };
  return (
    <>
      <DialogTitle>Próximo peso</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>{exercise.name}. Manda sobre el calculado hasta que se registre la próxima sesión.</Typography>
        <NumberInput label="Próximo peso" captionText="kg" max={1000} step={progressionOf(state, exercise).step} value={weight} onChange={(_, value) => setValue(value)} />
      </DialogContent>
      <DialogActions>
        {next?.manual && <Button color="inherit" onClick={() => save(null)}>Usar el calculado</Button>}
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!ok} onClick={() => save(weight)}>Guardar</Button>
      </DialogActions>
    </>
  );
}
