'use client';

import type { Measurement } from 'src/types/progress';

import { z } from 'zod';
import dayjs from 'dayjs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { toISO } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

// ----------------------------------------------------------------------

const required = (min: number, max: number) =>
  z
    .number({ error: 'Rellena este campo' })
    .min(min, `Mínimo ${min}`)
    .max(max, `Máximo ${max}`);
const optional = (max: number) => z.number().min(1, 'Mínimo 1').max(max, `Máximo ${max}`).nullable();

const schema = z
  .object({
    date: z.string({ error: 'Elige una fecha' }),
    weight: required(40, 250),
    waist: required(50, 200),
    neck: required(25, 70),
    strength: z.enum(['same', 'worse']),
    bench: optional(500),
    squat: optional(600),
    row: optional(500),
    notes: z.string().max(500, 'Máximo 500 caracteres'),
  })
  .refine((v) => v.waist > v.neck, { path: ['waist'], message: 'Debe ser mayor que el cuello' });

type FormInput = { [K in keyof z.input<typeof schema>]: z.input<typeof schema>[K] | null };

type Props = { open: boolean; onClose: () => void; edit?: Measurement };

export function MeasurementDialog({ open, onClose, edit }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {open && <MeasurementForm onClose={onClose} edit={edit} />}
    </Dialog>
  );
}

const MAIN = [
  { name: 'weight', label: 'Peso medio', unit: 'kg', min: 40, max: 250, step: 0.1 },
  { name: 'waist', label: 'Cintura', unit: 'cm', min: 50, max: 200, step: 0.5 },
  { name: 'neck', label: 'Cuello', unit: 'cm', min: 25, max: 70, step: 0.5 },
];
const LIFTS = [
  { name: 'bench', label: 'Press banca', unit: 'kg', min: 1, max: 500, step: 2.5 },
  { name: 'squat', label: 'Sentadilla', unit: 'kg', min: 1, max: 600, step: 2.5 },
  { name: 'row', label: 'Remo', unit: 'kg', min: 1, max: 500, step: 2.5 },
];

function MeasurementForm({ onClose, edit }: Omit<Props, 'open'>) {
  const { state, update, latest } = useProgress();
  const taken = state.measurements.map((m) => m.date).filter((d) => d !== edit?.date);
  const today = toISO(new Date());

  const methods = useForm<FormInput, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      date: edit?.date ?? (taken.includes(today) ? null : today),
      weight: edit?.weight ?? null,
      waist: edit?.waist ?? null,
      neck: edit?.neck ?? latest.neck,
      strength: edit?.strength ?? 'same',
      bench: edit?.bench ?? null,
      squat: edit?.squat ?? null,
      row: edit?.row ?? null,
      notes: edit?.notes ?? '',
    },
  });

  const onSubmit = methods.handleSubmit((data) => {
    const day = dayjs(data.date);
    const date = day.format('YYYY-MM-DD');
    if (!day.isValid() || date > today) {
      methods.setError('date', { message: 'Elige una fecha de hoy o anterior' });
      return;
    }
    if (taken.includes(date)) {
      methods.setError('date', { message: 'Ya hay una medición ese día: edítala en vez de añadir otra' });
      return;
    }
    const item: Measurement = {
      date,
      weight: data.weight,
      waist: data.waist,
      neck: data.neck,
      strength: data.strength,
      bench: data.bench ?? undefined,
      squat: data.squat ?? undefined,
      row: data.row ?? undefined,
      notes: data.notes.trim() || undefined,
    };
    update((prev) => ({
      ...prev,
      measurements: [...prev.measurements.filter((m) => m.date !== edit?.date), item].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    }));
    toast.success(edit ? 'Medición actualizada' : 'Medición guardada');
    onClose();
  });

  const usedForExpenditure = !!edit && state.profile.measured?.date === edit.date;
  const reference = (name: string) => latest[name as 'weight'] ?? undefined;

  const renderNumbers = (fields: typeof MAIN) => (
    <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
      {fields.map(({ unit, ...f }) => (
        <div key={f.name}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>{f.label}</Typography>
          <Field.NumberInput {...f} captionText={unit} reference={reference(f.name)} />
        </div>
      ))}
    </Box>
  );

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>{edit ? 'Editar medición' : 'Nueva medición'}</DialogTitle>
      <DialogContent>
        <Alert severity="info" variant="outlined" sx={{ mb: 3 }}>
          En ayunas, con la media de peso de 3 días. Cintura a la altura del ombligo, sin meter barriga.
        </Alert>
        {usedForExpenditure && (
          <Alert severity="warning" sx={{ mb: 3 }}>Su gasto real se calculó con esta medición. Si la cambias, revísalo después en la calculadora.</Alert>
        )}
        <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.DatePicker
            name="date"
            label="Fecha"
            disableFuture
            shouldDisableDate={(day) => taken.includes(dayjs(day).format('YYYY-MM-DD'))}
          />
          {renderNumbers(MAIN)}
          <Field.Select
            name="strength"
            label="Fuerza desde la última vez"
            slotProps={{ select: { sx: { textTransform: 'none' } } }}
          >
            <MenuItem value="same">Igual o mejor</MenuItem>
            <MenuItem value="worse">Peor en varios ejercicios</MenuItem>
          </Field.Select>
          <Typography variant="overline" sx={{ mb: -2, color: 'text.disabled' }}>Marcas (opcional)</Typography>
          {renderNumbers(LIFTS)}
          <Field.Text name="notes" label="Notas (opcional)" multiline minRows={2} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained">Guardar</Button>
      </DialogActions>
    </Form>
  );
}
