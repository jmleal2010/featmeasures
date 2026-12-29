'use client';

import type { Diet } from 'src/lib/plan';
import type { AppState } from 'src/types/progress';

import { z } from 'zod';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { num } from 'src/lib/format';
import { todayISO } from 'src/lib/coach';
import { saveHabit, habitRecord } from 'src/lib/habits';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { useAccess } from 'src/auth/session';

import { GoalField } from './goals-dialog';

// ----------------------------------------------------------------------

const optional = (max: number) => z.number().min(0).max(max, `Máximo ${num(max)}`).nullable();

const schema = z
  .object({
    date: z.string({ error: 'Elige una fecha' }).refine((v) => dayjs(v).isValid() && dayjs(v).format('YYYY-MM-DD') <= todayISO(), 'Elige una fecha de hoy o anterior'),
    steps: optional(100000),
    water: optional(10),
    sleep: optional(24),
    trained: z.boolean(),
    menu: z.boolean(),
  })
  .refine((v) => v.steps !== null || v.water !== null || v.sleep !== null || v.trained || v.menu, { path: ['steps'], message: 'Apunta al menos un dato' });

const valuesFor = (state: AppState, diet: Diet, date: string) => {
  const { steps = null, water = null, sleep = null, trained, menu } = habitRecord(state, diet, date);
  return { steps, water, sleep, trained, menu };
};

type Props = { open: boolean; onClose: () => void; date?: string };

export function HabitDialog({ open, onClose, date }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {open && <HabitForm onClose={onClose} date={date} />}
    </Dialog>
  );
}

function HabitForm({ onClose, date: initial = todayISO() }: Omit<Props, 'open'>) {
  const { state, diet, update } = useProgress();
  const { food } = useAccess();
  const methods = useForm<z.input<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { date: initial, ...valuesFor(state, diet, initial) },
  });
  const { reset } = methods;
  const picked = methods.watch('date');
  const goals = habitRecord(state, diet, picked && dayjs(picked).isValid() ? dayjs(picked).format('YYYY-MM-DD') : initial).goals;

  // Al cambiar de día se carga lo que ya hubiera apuntado
  useEffect(() => {
    if (picked && dayjs(picked).isValid()) reset({ date: picked, ...valuesFor(state, diet, dayjs(picked).format('YYYY-MM-DD')) });
  }, [picked, reset, state, diet]);

  const onSubmit = methods.handleSubmit((data) => {
    const day = dayjs(data.date).format('YYYY-MM-DD');
    update((prev) =>
      saveHabit(prev, diet, day, {
        steps: data.steps ?? undefined,
        water: data.water ?? undefined,
        sleep: data.sleep ?? undefined,
        trained: data.trained || undefined,
        menu: data.menu,
      })
    );
    toast.success('Día guardado');
    onClose();
  });

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>Registrar día</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.DatePicker name="date" label="Día" disableFuture />
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
            <GoalField name="steps" label="Pasos" unit="pasos" max={100000} step={500} helperText={`Meta: ${num(goals.steps)}`} />
            <GoalField name="water" label="Agua" unit="litros" max={10} step={0.25} helperText={`Meta: ${num(goals.water, goals.water % 1 ? 2 : 0)} l`} />
            <GoalField name="sleep" label="Sueño" unit="horas" max={24} step={0.5} helperText={`Meta: ${num(goals.sleep, goals.sleep % 1 ? 1 : 0)} h`} />
          </Box>
          <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
            <Field.Switch name="trained" label="Ha entrenado" />
            {food && <Field.Switch name="menu" label="Ha seguido todo el menú" />}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained">Guardar</Button>
      </DialogActions>
    </Form>
  );
}
