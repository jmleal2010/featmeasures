'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { num } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';
import { changeGoals, currentGoals } from 'src/lib/habits';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

// ----------------------------------------------------------------------

const required = (min: number, max: number) =>
  z.number({ error: 'Rellena este campo' }).min(min, `Mínimo ${num(min, min % 1 ? 1 : 0)}`).max(max, `Máximo ${num(max)}`);

/** Por debajo de este índice de masa corporal ya es peso insuficiente */
const MIN_BMI = 18.5;

type Props = { open: boolean; onClose: () => void };

export function GoalsDialog({ open, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {open && <GoalsForm onClose={onClose} />}
    </Dialog>
  );
}

function GoalsForm({ onClose }: Omit<Props, 'open'>) {
  const { state, latest, update } = useProgress();
  const goals = currentGoals(state);
  const minWeight = Math.max(40, Math.ceil(MIN_BMI * (state.profile.height / 100) ** 2));

  const schema = z.object({
    weight: z.number().min(minWeight, `Mínimo ${minWeight} kg: menos sería peso insuficiente`).max(250, 'Máximo 250').nullable(),
    steps: required(1000, 30000),
    water: required(0.5, 5),
    sleep: required(5, 12),
  });
  type Values = z.infer<typeof schema>;

  const methods = useForm<{ [K in keyof Values]: Values[K] | null }, unknown, Values>({
    resolver: zodResolver(schema) as any,
    defaultValues: { weight: goals.weight, steps: goals.steps, water: goals.water, sleep: goals.sleep },
  });

  const onSubmit = methods.handleSubmit((data) => {
    if (Object.entries(data).some(([key, value]) => goals[key as keyof Values] !== value)) {
      update((prev) => ({ ...prev, goals: changeGoals(prev, data) }));
      toast.success('Metas guardadas');
    }
    onClose();
  });

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>Metas</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
          Cuentan desde hoy. Lo que ya haya conseguido con las metas anteriores no se pierde.
        </Typography>
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <GoalField name="weight" label="Peso objetivo" unit="kg" min={minWeight} max={250} step={0.5} reference={latest.weight} helperText={`Ahora pesa ${num(latest.weight, 1)} kg. Puede quedar vacío.`} />
          <GoalField name="steps" label="Pasos al día" unit="pasos" min={1000} max={30000} step={500} />
          <GoalField name="water" label="Agua al día" unit="litros" min={0.5} max={5} step={0.25} />
          <GoalField name="sleep" label="Sueño por noche" unit="horas" min={5} max={12} step={0.5} />
        </Box>
        <Typography variant="caption" component="p" sx={{ mt: 3, color: 'text.secondary' }}>
          La grasa ({num(goals.fat)} %) y la masa magra ({num(goals.lean)} kg) objetivo se cambian en Calculadora.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained">Guardar</Button>
      </DialogActions>
    </Form>
  );
}

type FieldProps = { name: string; label: string; unit: string; min?: number; max: number; step: number; reference?: number; helperText?: string };

export function GoalField({ unit, ...other }: FieldProps) {
  return (
    <div>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>{other.label}</Typography>
      <Field.NumberInput {...other} captionText={unit} />
    </div>
  );
}
