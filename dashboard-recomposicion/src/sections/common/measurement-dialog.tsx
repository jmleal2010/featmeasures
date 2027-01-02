'use client';

import type { ExtraKey, Measurement } from 'src/types/progress';

import { z } from 'zod';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Accordion from '@mui/material/Accordion';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';

import { num, toISO } from 'src/lib/format';
import { MAX_WEIGH_INS } from 'src/store/repository';
import { useProgress } from 'src/store/progress-context';
import { FOLDS, EXTRAS, GIRTHS } from 'src/lib/extra-measures';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';

// ----------------------------------------------------------------------

const required = (min: number, max: number) =>
  z
    .number({ error: 'Rellena este campo' })
    .min(min, `Mínimo ${min}`)
    .max(max, `Máximo ${max}`);
const optional = (max: number, min = 1) => z.number().min(min, `Mínimo ${min}`).max(max, `Máximo ${max}`).nullable();

/** «80,2 79,8 80» → [80.2, 79.8, 80]. Vacío, []. Si algo no es un peso, null. */
function parseWeights(text: string) {
  const list = text.split(/[\s;/]+/).filter(Boolean).map((v) => Number(v.replace(/,$/, '').replace(',', '.')));
  const ok = !list.length || (list.length >= 2 && list.length <= MAX_WEIGH_INS && list.every((v) => v >= 40 && v <= 250));
  return ok ? list : null;
}

const schema = z
  .object({
    date: z.string({ error: 'Elige una fecha' }),
    weight: required(40, 250),
    waist: required(50, 200),
    neck: required(25, 70),
    strength: z.enum(['same', 'worse']),
    weighIns: z.string().refine((v) => parseWeights(v) !== null, 'Escribe entre 2 y 14 pesos, de 40 a 250 kg, separados por espacios'),
    adherence: z.enum(['', 'good', 'poor']),
    bench: optional(500),
    squat: optional(600),
    row: optional(500),
    notes: z.string().max(500, 'Máximo 500 caracteres'),
    extra: z.object(Object.fromEntries(EXTRAS.map((e) => [e.key, optional(e.max, e.min)])) as Record<ExtraKey, ReturnType<typeof optional>>),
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

type NumberField = { name: string; label: string; unit: string; min: number; max: number; step: number };

const MAIN: NumberField[] = [
  { name: 'weight', label: 'Peso medio', unit: 'kg', min: 40, max: 250, step: 0.1 },
  { name: 'waist', label: 'Cintura', unit: 'cm', min: 50, max: 200, step: 0.5 },
  { name: 'neck', label: 'Cuello', unit: 'cm', min: 25, max: 70, step: 0.5 },
];
const LIFTS: NumberField[] = [
  { name: 'bench', label: 'Press banca', unit: 'kg', min: 1, max: 500, step: 2.5 },
  { name: 'squat', label: 'Sentadilla', unit: 'kg', min: 1, max: 600, step: 2.5 },
  { name: 'row', label: 'Remo', unit: 'kg', min: 1, max: 500, step: 2.5 },
];

const extraFields = (list: typeof EXTRAS): NumberField[] => list.map(({ key, ...f }) => ({ ...f, name: `extra.${key}` }));
/** Para decir arriba qué falta por corregir */
const mean = (list: number[]) => Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10;

const LABELS: Record<string, string> = { date: 'Fecha', weighIns: 'Pesajes de estos días', notes: 'Notas', ...Object.fromEntries([...MAIN, ...LIFTS].map((f) => [f.name, f.label])), ...Object.fromEntries(EXTRAS.map((e) => [e.key, e.label])) };

function MeasurementForm({ onClose, edit }: Omit<Props, 'open'>) {
  const { state, update, latest } = useProgress();
  const taken = state.measurements.map((m) => m.date).filter((d) => d !== edit?.date);
  const today = toISO(new Date());
  const [more, setMore] = useState(!!edit?.extra);

  const methods = useForm<FormInput, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      date: edit?.date ?? (taken.includes(today) ? null : today),
      weight: edit?.weight ?? null,
      waist: edit?.waist ?? null,
      neck: edit?.neck ?? latest.neck,
      strength: edit?.strength ?? 'same',
      weighIns: edit?.weighIns?.map((v) => num(v, 1)).join('  ') ?? '',
      adherence: edit?.adherence ?? '',
      bench: edit?.bench ?? null,
      squat: edit?.squat ?? null,
      row: edit?.row ?? null,
      notes: edit?.notes ?? '',
      extra: Object.fromEntries(EXTRAS.map(({ key }) => [key, edit?.extra?.[key] ?? null])) as Record<ExtraKey, number | null>,
    },
  });
  const { errors } = methods.formState;
  const wrong = Object.keys({ ...errors, ...errors.extra }).flatMap((key) => LABELS[key] ?? []);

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
    // Si el peso se corrigió a mano después, manda ese y los sueltos ya no valen
    const typed = parseWeights(data.weighIns);
    const weights = typed?.length && mean(typed) === data.weight ? typed : undefined;
    const extra = EXTRAS.flatMap(({ key }) => (data.extra[key] === null ? [] : [[key, data.extra[key]]]));
    const item: Measurement = {
      date,
      weight: data.weight,
      waist: data.waist,
      neck: data.neck,
      strength: data.strength,
      weighIns: weights?.length ? weights : undefined,
      adherence: data.adherence || undefined,
      bench: data.bench ?? undefined,
      squat: data.squat ?? undefined,
      row: data.row ?? undefined,
      notes: data.notes.trim() || undefined,
      extra: extra.length ? Object.fromEntries(extra) : undefined,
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
  const reference = (name: string) => (name.startsWith('extra.') ? latest.extra?.[name.slice(6) as ExtraKey] : latest[name as 'weight']) ?? undefined;

  const renderNumbers = (fields: NumberField[]) => (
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
      {/* Fuera de lo que se desplaza: se ve aunque se haya bajado */}
      {!!wrong.length && <Alert severity="error" sx={{ mx: 3, mb: 2, flexShrink: 0 }}>No se puede guardar. Revisa: {wrong.join(', ')}.</Alert>}
      <DialogContent>
        <Alert severity="info" variant="outlined" sx={{ mb: 3 }}>
          En ayunas, con la media de peso de 3 días o, mejor, de 7: así se distingue un cambio real de una oscilación. Cintura a la altura del ombligo, sin meter barriga.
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
          <Field.Text
            name="weighIns"
            label="Pesajes de estos días (opcional)"
            placeholder="80,2  79,8  80,5"
            helperText={errors.weighIns?.message ?? 'Sepáralos con espacios y te calculo la media.'}
            onChange={(e) => {
              methods.setValue('weighIns', e.target.value, { shouldValidate: !!errors.weighIns });
              const list = parseWeights(e.target.value);
              if (list?.length) methods.setValue('weight', mean(list), { shouldValidate: true });
            }}
          />
          {renderNumbers(MAIN)}
          <Field.Select name="adherence" label="¿Ha seguido la dieta?" slotProps={{ select: { displayEmpty: true, sx: { textTransform: 'none' } }, inputLabel: { shrink: true } }}>
            <MenuItem value="">Sin apuntar</MenuItem>
            <MenuItem value="good">Bien: al menos 8 de cada 10 comidas</MenuItem>
            <MenuItem value="poor">A medias o poco</MenuItem>
          </Field.Select>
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
          <Accordion disableGutters variant="outlined" expanded={more || !!errors.extra} onChange={(_, open) => setMore(open)} sx={{ borderRadius: 1.5, '&::before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<Iconify icon="eva:arrow-ios-downward-fill" />} sx={{ '&&&': { px: 2 } }}>
              <Typography component="span" variant="subtitle2">Más medidas (opcional)</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ '&&&': { px: 2, pb: 2 }, gap: 2, display: 'flex', flexDirection: 'column' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Solo para seguir su evolución: no cambian su % de grasa, los demás cálculos ni los avisos. Mide siempre el mismo lado.
              </Typography>
              {renderNumbers(extraFields(GIRTHS))}
              {renderNumbers(extraFields(FOLDS))}
            </AccordionDetails>
          </Accordion>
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
