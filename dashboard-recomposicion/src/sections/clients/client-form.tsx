'use client';

import type { Profile } from 'src/types/progress';
import type { Client, Intake, ClientFile, ClientStatus } from 'src/types/coach';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFormContext } from 'react-hook-form';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { fCurrency } from 'src/utils/format-number';

import { num } from 'src/lib/format';
import { PHASE_NAMES } from 'src/lib/projection';
import { useCoach } from 'src/store/coach-context';
import { startFrom, missingData } from 'src/lib/intake';
import { BMR, bodyFat, targets } from 'src/lib/nutrition';
import { fichaOf, withFiles, storeFiles } from 'src/store/file-store';
import { newId, STATUS, withLog, NO_PLAN, todayISO, WEEKDAYS, fullMonth, weeksLabel, startMonths, interestPlan, contractPlan } from 'src/lib/coach';

import { toast } from 'src/components/snackbar';
import { Form, Field } from 'src/components/hook-form';

import { useAccess } from 'src/auth/session';

import { useChangeStatus } from './status-context';
import { useKcalNotice } from '../common/kcal-notice';
import { STORAGE_ERROR } from '../client-files/upload-dialog';
import { useFicha, FichaPicker } from '../client-files/ficha-picker';

// ----------------------------------------------------------------------

const required = (min: number, max: number) =>
  z.number({ error: 'Rellena este campo' }).min(min, `Mínimo ${min}`).max(max, `Máximo ${max}`);

export const personal = {
  name: z.string().trim().min(1, 'Escribe el nombre').max(80, 'Máximo 80 caracteres'),
  email: z.union([z.literal(''), z.email('El correo no es válido')]),
  phone: z.string().max(30, 'Máximo 30 caracteres'),
  goal: z.string().max(300, 'Máximo 300 caracteres'),
  notes: z.string().max(1000, 'Máximo 1000 caracteres'),
};

const status = z.enum(['pending', 'active', 'paused']);
const contact = z.object({ ...personal, status, planId: z.string(), month: z.string() });

/** Editar, o dar de alta a alguien pendiente: basta con su contacto y lo que le interesa */
const editSchema = contact.refine((v) => v.status !== 'pending' || !!v.month, { path: ['month'], message: 'Elige el mes' });

const createSchema = z
  .object({
    ...contact.shape,
    paid: z.boolean(),
    phase: z.enum(['deficit', 'maintenance', 'surplus']),
    days: z.array(z.string()).min(1, 'Elige al menos un día'),
    sex: z.enum(['h', 'm'], { error: 'Elige el sexo' }),
    age: required(18, 90),
    height: required(130, 220),
    activity: z.coerce.number().min(1, 'Elige su actividad'),
    weight: required(40, 250),
    waist: required(50, 200),
    neck: required(25, 70),
    hip: z.number().min(60, 'Mínimo 60').max(200, 'Máximo 200').nullable(),
  })
  .refine((v) => v.waist > v.neck, { path: ['waist'], message: 'Debe ser mayor que el cuello' })
  .refine((v) => v.sex === 'h' || v.hip !== null, { path: ['hip'], message: 'Hace falta para estimar la grasa' });

type Props = { open: boolean; client?: Client; /** Pide a un pendiente los datos que le faltan para dejarlo en este estado */ activateAs?: ClientStatus; onClose: () => void; onCreated?: (id: string) => void };

/** Alta y edición de clientes */
export function ClientFormDialog({ open, client, activateAs, onClose, onCreated }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={client && !activateAs ? 'sm' : 'md'}>
      {open && (client && !activateAs ? <EditForm client={client} onClose={onClose} /> : <CreateForm client={client} initial={activateAs} onClose={onClose} onCreated={onCreated} />)}
    </Dialog>
  );
}

const grid = { gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } };
const plainSelect = { select: { sx: { textTransform: 'none' } } };

export function PersonalFields() {
  return (
    <Box sx={grid}>
      <Field.Text name="name" label="Nombre" sx={{ gridColumn: { sm: '1 / -1' } }} />
      <Field.Text name="email" label="Correo (opcional)" />
      <Field.Text name="phone" label="Teléfono (opcional)" />
    </Box>
  );
}

function StatusField({ options }: { options: ClientStatus[] }) {
  return (
    <Field.Select name="status" label="Estado" slotProps={plainSelect}>
      {options.map((value) => <MenuItem key={value} value={value}>{STATUS[value].label}</MenuItem>)}
    </Field.Select>
  );
}

const ALL_STATUS: ClientStatus[] = ['active', 'pending', 'paused'];

/** Qué plan quiere y cuándo empezaría: de aquí sale la previsión */
function InterestFields({ client }: { client?: Client }) {
  const { state } = useCoach();
  return (
    <Box sx={grid}>
      <Field.Select name="planId" label="Plan que le interesa" slotProps={{ select: { displayEmpty: true, sx: { textTransform: 'none' } }, inputLabel: { shrink: true } }}>
        <MenuItem value="">Sin decidir</MenuItem>
        {state.plans.map((p) => <MenuItem key={p.id} value={p.id}>{`${p.name} · ${fCurrency(p.price)}`}</MenuItem>)}
      </Field.Select>
      <Field.Select name="month" label="Mes en que empezaría">
        {startMonths(client?.interest?.month).map((m) => <MenuItem key={m} value={m}>{fullMonth(m)}</MenuItem>)}
      </Field.Select>
    </Box>
  );
}

function EditForm({ client, onClose }: { client: Client; onClose: () => void }) {
  const { state, updateClient } = useCoach();
  const changeStatus = useChangeStatus();
  const methods = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: {
      name: client.name,
      email: client.email,
      phone: client.phone,
      goal: client.goal,
      notes: client.notes,
      status: client.status,
      planId: interestPlan(state, client)?.id ?? '',
      month: client.interest?.month ?? '',
    },
  });
  const pending = methods.watch('status') === 'pending';

  const onSubmit = methods.handleSubmit(({ status: next, planId, month, ...data }) => {
    updateClient(client.id, (prev) => ({ ...prev, ...data, ...(next === 'pending' && { interest: { planId: planId || null, month } }) }));
    if (next === client.status) toast.success('Cliente actualizado');
    else changeStatus(client, next);
    onClose();
  });

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>Editar cliente</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <PersonalFields />
          <StatusField options={ALL_STATUS} />
          {pending && <InterestFields client={client} />}
          <Field.Text name="goal" label="Objetivo" multiline minRows={2} />
          <Field.Text name="notes" label="Notas privadas" multiline minRows={3} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained">Guardar</Button>
      </DialogActions>
    </Form>
  );
}

const NUMBERS = [
  { name: 'age', label: 'Edad', captionText: 'años', min: 18, max: 90, step: 1 },
  { name: 'height', label: 'Altura', captionText: 'cm', min: 130, max: 220, step: 1 },
  { name: 'weight', label: 'Peso', captionText: 'kg', min: 40, max: 250, step: 0.1 },
  { name: 'waist', label: 'Cintura', captionText: 'cm', min: 50, max: 200, step: 0.5 },
  { name: 'neck', label: 'Cuello', captionText: 'cm', min: 25, max: 70, step: 0.5 },
  { name: 'hip', label: 'Cadera', captionText: 'cm', min: 60, max: 200, step: 0.5 },
] as const;

/** Con qué empieza todo el mundo. Después se cambia en Calculadora. */
const START = { bmrFormula: 'tenHaaf', deficit: 0.15, surplus: 200, proteinPerKg: 2, leanGainPerYear: 1.5 } as const;

/** El domingo siempre se descansa */
export const TRAINING_DAYS = WEEKDAYS.slice(0, 6).map((label, i) => ({ label, value: String(i) }));

type CreateValues = z.output<typeof createSchema>;
/** `''` es un desplegable sin elegir */
type CreateInput = { [K in keyof CreateValues]: CreateValues[K] | null | '' };

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  goal: '',
  sex: 'h' as const,
  activity: 1.55,
  days: ['0', '1', '2', '3', '4'],
  age: null,
  height: null,
  weight: null,
  waist: null,
  neck: null,
  hip: null,
};

/** Valores del alta con el cuestionario. Lo que no diga con claridad queda sin elegir, no con un valor cualquiera. */
function fromIntake(intake: Intake | null | undefined): Pick<CreateInput, keyof typeof EMPTY> {
  if (!intake) return EMPTY;
  const { sex, days, ...data } = startFrom(intake);
  return { ...data, sex: sex ?? '', activity: '', days: days ?? EMPTY.days };
}

const said = (answer?: string) => (answer ? `Respondió: «${answer.length > 160 ? `${answer.slice(0, 160)}…` : answer}»` : undefined);

/** Primera estimación, en cuanto hay datos para hacerla */
function Estimate({ saidFat }: { saidFat?: string }) {
  const [sex, age, height, weight, waist, neck, hip, activity] = useFormContext<CreateInput>().watch(['sex', 'age', 'height', 'weight', 'waist', 'neck', 'hip', 'activity']);
  if (!sex || !age || !height || !weight || !activity) return null;
  const fat = waist && neck ? bodyFat({ sex, height, hip: hip || undefined }, waist, neck) : null;
  const facts = [
    ['Gasto diario', `≈ ${num(BMR.tenHaaf({ sex, height, age }, weight) * Number(activity))} kcal`],
    ['Grasa', fat === null ? 'Falta alguna medida' : `≈ ${num(fat, 1)} %`],
    ['Masa magra', fat === null ? '—' : `≈ ${num(weight * (1 - fat / 100), 1)} kg`],
  ];
  return (
    <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: 'background.neutral' }}>
      <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Estimación inicial</Typography>
      <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
        {facts.map(([label, value]) => (
          <div key={label}>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>{label}</Typography>
            <Typography variant="subtitle1">{value}</Typography>
          </div>
        ))}
      </Box>
      <Typography variant="caption" sx={{ mt: 1.5, display: 'block', color: 'text.secondary' }}>
        La grasa por cinta puede fallar 3–4 puntos.{saidFat && ` En el cuestionario puso: «${saidFat.slice(0, 80)}».`}
      </Typography>
    </Box>
  );
}

function CreateForm({ client: pendingClient, initial = 'active', onClose, onCreated }: { client?: Client; initial?: ClientStatus; onClose: () => void; onCreated?: (id: string) => void }) {
  const { state, update } = useCoach();
  const saved = pendingClient?.intake;
  const start = fromIntake(saved);
  const methods = useForm<CreateInput, unknown, CreateValues>({
    // A un pendiente no se le piden todavía las medidas
    resolver: ((values: CreateInput, ...rest: [any, any]) => (zodResolver(values.status === 'pending' ? editSchema : createSchema) as any)(values, ...rest)) as any,
    defaultValues: {
      ...start,
      name: pendingClient?.name ?? '',
      email: pendingClient?.email || start.email,
      phone: pendingClient?.phone || start.phone,
      goal: pendingClient?.goal || start.goal,
      status: initial,
      planId: (pendingClient && interestPlan(state, pendingClient)?.id) ?? '',
      month: pendingClient?.interest?.month ?? '',
      paid: false,
      phase: 'maintenance',
      notes: pendingClient?.notes ?? '',
    },
  });
  const { food } = useAccess();
  const [sex, planId, chosen, age, height, weight, activity, days, phase] = methods.watch(['sex', 'planId', 'status', 'age', 'height', 'weight', 'activity', 'days', 'phase']);
  const pending = chosen === 'pending';
  const profile = { ...START, sex, age, height, activity: Number(activity), trainingDays: days?.length } as Profile;
  const ready = food && !pending && sex && age && height && weight && activity && days?.length && phase;
  const kcal = useKcalNotice(profile, ready ? targets(profile, weight, phase) : null);
  const { dirtyFields } = methods.formState;

  /** Rellena lo que esté vacío. Lo que ya se sabía o se ha escrito a mano no se toca. */
  const fill = (person: Intake | null) => {
    if (saved) return;
    const data = fromIntake(person);
    (Object.keys(EMPTY) as (keyof typeof EMPTY)[]).forEach((key) => {
      const known = pendingClient && (['name', 'email', 'phone', 'goal'] as string[]).includes(key) && pendingClient[key as 'name'];
      if (!dirtyFields[key] && !known) methods.setValue(key, data[key]);
    });
    methods.clearErrors();
  };
  const ficha = useFicha({ clientName: pendingClient?.name, onPerson: fill });
  const intake = saved ?? ficha.person;
  const missing = intake ? missingData(intake) : [];

  const onSubmit = methods.handleSubmit(async (data) => {
    if (ficha.reading || ficha.undecided) {
      toast.error(ficha.reading ? 'Espera a que termine de leer la ficha' : 'Elige de quién es la ficha');
      return;
    }
    const today = todayISO();
    let added: ClientFile[];
    try {
      added = await storeFiles(ficha.toStore(), 'ficha');
    } catch {
      toast.error(STORAGE_ERROR);
      return;
    }
    const withAnswers = (c: Client) => (intake && !c.intake ? withLog({ ...c, intake }, 'Cuestionario inicial cargado') : c);
    const base = {
      ...(pendingClient ?? { id: newId(), plan: null, photos: [], log: [] }),
      files: withFiles(pendingClient?.files ?? [], added),
      name: data.name,
      email: data.email,
      phone: data.phone,
      goal: data.goal,
      notes: data.notes,
      createdAt: today,
      status: data.status,
    };
    if (data.status === 'pending') {
      const created = withAnswers(withLog({ ...base, interest: { planId: data.planId || null, month: data.month }, state: null }, 'Alta como pendiente'));
      update((prev) => ({ ...prev, clients: [created, ...prev.clients] }));
      toast.success(`${created.name} queda pendiente`);
      onClose();
      onCreated?.(created.id);
      return;
    }
    const hip = data.sex === 'm' ? (data.hip ?? undefined) : undefined;
    const fat = bodyFat({ sex: data.sex, height: data.height, hip }, data.waist, data.neck);
    const lean = data.weight * (1 - (fat ?? 25) / 100);
    const goalLeanMin = Math.min(126, Math.max(40, Math.round(lean + 1)));
    const client = withAnswers(withLog(
      {
        ...base,
        interest: null,
        state: {
          version: 1,
          profile: {
            ...START,
            sex: data.sex,
            age: data.age,
            height: data.height,
            hip,
            activity: data.activity,
            trainingDays: data.days.length,
            targetBodyFat: data.sex === 'h' ? 15 : 24,
            goalLeanMin,
            goalLeanMax: goalLeanMin + 3,
          },
          phase: data.phase,
          routineDays: data.days.map(Number).sort(),
          phaseStart: today,
          planStart: today,
          adjustment: 0,
          appliedDecisions: [],
          measurements: [{ date: today, weight: data.weight, waist: data.waist, neck: data.neck, strength: 'same', notes: 'Medición inicial' }],
          doneMeals: {},
        },
      },
      'Alta como cliente'
    ));
    const plan = state.plans.find((p) => p.id === data.planId);
    update((prev) => {
      const next = { ...prev, clients: pendingClient ? prev.clients.map((c) => (c.id === client.id ? client : c)) : [client, ...prev.clients] };
      return plan ? contractPlan(next, client.id, plan, today, data.paid) : next;
    });
    toast.success(`${client.name} ya es cliente`);
    onClose();
    onCreated?.(client.id);
  });

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>{pendingClient ? `Datos de partida de ${pendingClient.name}` : 'Nuevo cliente'}</DialogTitle>
      {/* Fijo arriba: desde el botón de guardar se tiene que ver por qué no deja */}
      {kcal.notice && <Box sx={{ px: 3, py: 1, top: 0, zIndex: 9, position: 'sticky', bgcolor: 'background.paper' }}>{kcal.notice}</Box>}
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {!fichaOf(pendingClient?.files ?? []) && <FichaPicker ficha={ficha} clientName={pendingClient?.name} title="Ficha o cuestionario inicial (opcional)" />}
          {intake && (
            <Alert severity={missing.length && !pending ? 'warning' : 'success'}>
              He rellenado lo que dice el cuestionario. Repásalo antes de guardar.
              {!!missing.length && !pending && ` No he encontrado con claridad: ${missing.join(', ')}.`}
            </Alert>
          )}
          <PersonalFields />
          <StatusField options={pendingClient ? ['active', 'paused'] : ALL_STATUS} />
          {pending ? <InterestFields /> : (
          <>
          <Typography variant="overline" sx={{ mb: -1, color: 'text.disabled' }}>Punto de partida</Typography>
          <Box sx={grid}>
            <Field.Select name="sex" label="Sexo" slotProps={plainSelect}>
              <MenuItem value="h">Hombre</MenuItem>
              <MenuItem value="m">Mujer</MenuItem>
            </Field.Select>
            <Field.Select name="activity" label="Actividad" helperText={said(intake?.answers.activity)} slotProps={plainSelect}>
              <MenuItem value={1.4}>Baja</MenuItem>
              <MenuItem value={1.55}>Media</MenuItem>
              <MenuItem value={1.7}>Alta</MenuItem>
              <MenuItem value={1.85}>Muy alta</MenuItem>
            </Field.Select>
          </Box>
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' } }}>
            {NUMBERS.filter((f) => f.name !== 'hip' || sex === 'm').map((f) => (
              <div key={f.name}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>{f.label}</Typography>
                <Field.NumberInput {...f} helperText={intake && startFrom(intake)[f.name] === null ? said(intake.answers[f.name]) : undefined} />
              </div>
            ))}
          </Box>
          <Estimate saidFat={intake?.answers.fat} />
          <Typography variant="overline" sx={{ mb: -1, color: 'text.disabled' }}>Fase y entrenamiento</Typography>
          <Box sx={grid}>
            <Field.Select name="phase" label="Fase" slotProps={plainSelect}>
              {(['deficit', 'maintenance', 'surplus'] as const).map((p) => <MenuItem key={p} value={p}>{PHASE_NAMES[p]}</MenuItem>)}
            </Field.Select>
            <Field.MultiSelect checkbox name="days" label="Días de entreno" options={TRAINING_DAYS} helperText={intake && [intake.answers.days && `Puede ${intake.answers.days} días.`, said(intake.answers.daysOff)].filter(Boolean).join(' ')} />
          </Box>
          <Typography variant="overline" sx={{ mb: -1, color: 'text.disabled' }}>Plan</Typography>
          <Box sx={{ ...grid, alignItems: 'center' }}>
            <Field.Select name="planId" label="Plan contratado" slotProps={{ ...plainSelect, select: { ...plainSelect.select, displayEmpty: true }, inputLabel: { shrink: true } }}>
              <MenuItem value="">{NO_PLAN} por ahora</MenuItem>
              {state.plans.map((p) => <MenuItem key={p.id} value={p.id}>{`${p.name} · ${fCurrency(p.price)} · ${weeksLabel(p.weeks)}`}</MenuItem>)}
            </Field.Select>
            {planId && <Field.Switch name="paid" label="Ya está pagado" />}
          </Box>
          </>
          )}
          <Field.Text name="goal" label="Objetivo (opcional)" placeholder="Qué quiere conseguir" />
          <Field.Text name="notes" label="Notas privadas (opcional)" multiline minRows={2} placeholder="Lesiones, alergias, horarios…" />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained" disabled={!kcal.ok} loading={methods.formState.isSubmitting}>{pendingClient ? 'Guardar' : 'Dar de alta'}</Button>
      </DialogActions>
    </Form>
  );
}
