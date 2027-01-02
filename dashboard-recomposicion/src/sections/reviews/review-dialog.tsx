'use client';

import type { Macros } from 'src/types/progress';
import type { Basis, Review } from 'src/lib/review';
import type { TrackedClient } from 'src/types/coach';

import { useMemo, useState, useContext, useCallback, createContext } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { capital } from 'src/lib/food';
import { PHASE_NAMES } from 'src/lib/projection';
import { useCoach } from 'src/store/coach-context';
import { isTracked, logChanges } from 'src/lib/coach';
import { dayDelta, trainsOn, createDiet } from 'src/lib/plan';
import { num, fDate, toISO, signed, daysBetween } from 'src/lib/format';
import { approve, LOW_KCAL, reviewOf, keepAsIs, targetsWith, pendingReviews } from 'src/lib/review';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { NumberInput } from 'src/components/number-input';

import { useAccess } from 'src/auth/session';

import { DataTable } from '../common/data-table';
import { useKcalNotice } from '../common/kcal-notice';

// ----------------------------------------------------------------------

/** Con `queue`, al decidir se abre el siguiente cliente pendiente */
const ReviewContext = createContext<(clientId: string, queue?: boolean) => void>(() => {});
export const useOpenReview = () => useContext(ReviewContext);

/** Una sola ventana de revisión, que se abre desde los avisos o desde el cliente */
export function ReviewProvider({ children }: { children: React.ReactNode }) {
  const { state } = useCoach();
  const [clientId, setClientId] = useState<string | null>(null);
  const [queue, setQueue] = useState(false);
  const { food } = useAccess();
  const open = useCallback((id: string, inQueue = false) => {
    setClientId(id);
    setQueue(inQueue);
  }, []);
  const onClose = () => setClientId(null);
  const waiting = queue && clientId ? pendingReviews(state, food).filter((r) => r.client.id !== clientId) : [];
  const client = state.clients.filter(isTracked).find((c) => c.id === clientId);
  return (
    <ReviewContext.Provider value={open}>
      {children}
      <Dialog open={!!client} onClose={onClose} fullWidth maxWidth="md">
        {client && <ReviewForm key={client.id} client={client} left={waiting.length} onClose={onClose} onDone={() => setClientId(waiting[0]?.client.id ?? null)} />}
      </Dialog>
    </ReviewContext.Provider>
  );
}

export const KIND_SEVERITY = { fix: 'warning', away: 'warning', over: 'error', goal: 'success' } as const;
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

type FormProps = { client: TrackedClient; /** Los que quedan después de este */ left: number; onClose: () => void; onDone: () => void };

function ReviewForm({ client, left, onClose, onDone }: FormProps) {
  const { state: coach, updateClient } = useCoach();
  const { state } = client;
  const { food } = useAccess();
  const review = useMemo(() => reviewOf(client, coach, food), [client, coach, food]);
  const { auto, current, next, limit, measurement, decision, findings } = review;
  // En automático se parte de la propuesta; en manual, de lo que ya tiene
  const start = auto ? next : current;
  const [weight, setWeight] = useState<number | null>(start.weight);
  const [adjustment, setAdjustment] = useState<number | null>(start.adjustment);

  const valid = weight !== null && weight >= 40 && weight <= 250 && adjustment !== null && Math.abs(adjustment) <= 1500;
  const basis: Basis = valid ? { weight, adjustment } : current;
  const same = basis.weight === current.weight && basis.adjustment === current.adjustment;
  const { ok, notice } = useKcalNotice(state.profile, food ? targetsWith(state, basis) : null, same ? { verb: 'Come', ask: false } : {});
  const list = state.measurements;
  const previous = list.length > 1 ? list[list.length - 2] : null;
  const links = paths.client(client.id);

  const save = (fn: typeof approve | typeof keepAsIs, text: string) => {
    updateClient(client.id, (c) => (isTracked(c) ? logChanges(c, fn(c.state, review, basis)) : c));
    toast.success(text);
    onDone();
  };

  return (
    <>
      <DialogTitle sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        Revisar a {client.name}
        {left > 0 && <Label color="warning">{left === 1 ? 'Queda 1 más' : `Quedan ${left} más`}</Label>}
        {food && <Label color={auto ? 'info' : 'default'}>{auto ? 'Automático' : 'Manual'}</Label>}
      </DialogTitle>
      <DialogContent>
        <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
          {notice}
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Medición del {fDate(measurement.date)}, en {PHASE_NAMES[state.phase].toLowerCase()}: {num(measurement.weight, 1)} kg y {num(measurement.waist, 1)} cm de cintura
            {previous && ` (${signed(measurement.weight - previous.weight)} kg y ${signed(measurement.waist - previous.waist)} cm en ${daysBetween(previous.date, measurement.date)} días)`}.
            {measurement.adherence && ` Ha seguido la dieta ${measurement.adherence === 'good' ? 'bien' : 'a medias o poco'}.`}
          </Typography>
          {findings.filter((f) => !notice || f.title !== LOW_KCAL).map((f) => (
            <Alert key={f.title} severity={KIND_SEVERITY[f.kind]} action={(f.kind === 'goal' || f.kind === 'over') && <Button size="small" color="inherit" component={RouterLink} href={links.goal} onClick={onClose}>Ver fases</Button>}>
              <AlertTitle>{f.title}</AlertTitle>
              {f.text}
            </Alert>
          ))}
          {!findings.length && (
            <Alert severity={decision?.severity === 'warning' ? 'info' : 'success'}>
              {decision?.severity === 'warning' && <AlertTitle>Ya revisado</AlertTitle>}
              {decision?.message ?? 'No se aprecia ningún desvío.'}
            </Alert>
          )}

          {food && (
            <>
              <div>
                <Typography variant="h6">{auto ? 'Cambio propuesto' : 'Ajustar a mano'}</Typography>
                <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
                  {auto
                    ? 'Puedes retocarlo antes de aprobarlo. Hasta entonces, sigue comiendo lo mismo.'
                    : `Cambia los valores y verás cómo quedaría.${decision?.adjustment ? ` La orientación para este ritmo es ${signed(decision.adjustment, 0)} kcal al día.` : ''}`}
                  {auto && limit && (next === current ? ` No te propongo recortar más: ya come menos de ${num(limit)} kcal, el mínimo orientativo.` : ` La propuesta no baja de ${num(limit)} kcal de media al día, el mínimo orientativo.`)}
                </Typography>
                <Box sx={{ mt: 2, gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                  <div>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Peso para calcular</Typography>
                    <NumberInput label="Peso para calcular" captionText="kg" min={40} max={250} step={0.1} value={weight} error={weight === null || weight < 40 || weight > 250} onChange={(_, v) => setWeight(v)} helperText={`Ahora usa ${num(current.weight, 1)} kg`} />
                  </div>
                  <div>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Ajuste sobre el plan</Typography>
                    <NumberInput label="Ajuste sobre el plan" captionText="kcal al día" min={-1500} max={1500} step={50} value={adjustment} error={adjustment === null || Math.abs(adjustment) > 1500} onChange={(_, v) => setAdjustment(v)} helperText={`Ahora tiene ${signed(current.adjustment, 0)} kcal`} />
                  </div>
                </Box>
              </div>

              <Preview client={client} current={current} next={basis} />
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Para cambiar la proteína por kilo, el déficit o la actividad, usa la <Button size="small" component={RouterLink} href={links.calculator} onClick={onClose} sx={{ mx: -0.5, verticalAlign: 'baseline' }}>calculadora</Button>. Para cambiar una comida concreta, el <Button size="small" component={RouterLink} href={links.plan} onClick={onClose} sx={{ mx: -0.5, verticalAlign: 'baseline' }}>menú semanal</Button>.
              </Typography>
            </>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1, '& > :not(style) ~ :not(style)': { ml: 0 } }}>
        <Button color="inherit" onClick={onClose} sx={{ mr: 'auto' }}>Decidir luego</Button>
        {food ? (
          <>
            <Button variant="outlined" color="inherit" onClick={() => save(keepAsIs, 'Revisado: sigue con las mismas cantidades')}>Dejar como está</Button>
            <Button variant="contained" disabled={!valid || same || !ok} onClick={() => save(approve, `Cantidades de ${client.name} actualizadas`)}>{auto ? 'Aprobar cambios' : 'Guardar cambios'}</Button>
          </>
        ) : (
          <Button variant="contained" disabled={!review.pending} onClick={() => save(keepAsIs, 'Marcado como revisado')}>Marcar como revisado</Button>
        )}
      </DialogActions>
    </>
  );
}

// ----------------------------------------------------------------------

type PreviewProps = { client: Review['client']; current: Basis; next: Basis };

/** Macros y gramos de ahora frente a los que tendría */
function Preview({ client: { state }, current, next }: PreviewProps) {
  const diet = useMemo(() => createDiet(state.diet), [state.diet]);
  const today = daysBetween(state.planStart, toISO(new Date()));
  const [day, setDay] = useState(today >= 0 ? today % 7 : 0);
  const week = today >= 0 ? Math.floor((today % 35) / 7) : 0;
  const [before, after] = [targetsWith(state, current), targetsWith(state, next)];

  const planned = diet.weeks[week][day];
  const mealsFor = (target: typeof before) => diet.adaptMeals(planned.meals, dayDelta(target, planned.rest, !trainsOn(state, day)), planned.delta);
  const [mealsNow, mealsNext] = [mealsFor(before), mealsFor(after)];
  const gramsOf = (meal: (typeof mealsNow)[number]) => {
    const total = new Map<string, number>();
    meal.items.forEach((item) => item.foods.forEach(([key, grams]) => total.set(key, (total.get(key) ?? 0) + grams)));
    return total;
  };
  const rows = mealsNow.flatMap((meal, i) => {
    const [a, b] = [gramsOf(meal), gramsOf(mealsNext[i])];
    return [...new Set([...a.keys(), ...b.keys()])].map((key, j) => ({
      id: `${i}:${key}`,
      meal: j ? '' : `${diet.blockName(meal.block)}, ${meal.time}`,
      name: capital(diet.foods[key].name),
      now: a.get(key) ?? 0,
      next: b.get(key) ?? 0,
    }));
  });

  const macro = (label: string, key: keyof Macros) => ({ label, now: before.training[key], next: after.training[key], unit: 'g' });
  const macros = [
    { label: 'Calorías de media', now: before.average, next: after.average, unit: 'kcal' },
    macro('Proteína', 'p'),
    macro('Carbohidratos', 'c'),
    macro('Grasas', 'f'),
  ];
  const cells = (now: number, then: number, unit: string) => {
    const diff = Math.round(then) - Math.round(now);
    return (
      <>
        <TableCell align="right">{num(now)} {unit}</TableCell>
        <TableCell align="right" sx={{ typography: diff ? 'subtitle2' : 'body2' }}>{num(then)} {unit}</TableCell>
        <TableCell align="right">{diff ? <Label color={diff > 0 ? 'info' : 'warning'}>{signed(diff, 0)} {unit}</Label> : 'Igual'}</TableCell>
      </>
    );
  };
  const amountCells = [
    { id: 'now', label: 'Ahora', align: 'right' as const },
    { id: 'next', label: 'Quedaría', align: 'right' as const },
    { id: 'change', label: 'Cambio', align: 'right' as const },
  ];

  return (
    <>
      <DataTable
        title="Macros"
        subheader="Los gramos, en un día de entrenamiento"
        headCells={[{ id: 'name', label: 'Objetivo' }, ...amountCells]}
        rows={macros.map((m) => (
          <TableRow hover key={m.label}>
            <TableCell>{m.label}</TableCell>
            {cells(m.now, m.next, m.unit)}
          </TableRow>
        ))}
      />
      <DataTable
        title="Comidas"
        subheader={`Semana ${week + 1} de su menú`}
        minWidth={620}
        action={
          <TextField select size="small" label="Día" value={day} onChange={(e) => setDay(Number(e.target.value))} sx={{ width: 140 }}>
            {DAYS.map((d, i) => <MenuItem key={d} value={i}>{d}</MenuItem>)}
          </TextField>
        }
        headCells={[{ id: 'meal', label: 'Comida' }, { id: 'name', label: 'Alimento' }, ...amountCells]}
        rows={rows.map((r) => (
          <TableRow hover key={r.id}>
            <TableCell sx={{ typography: 'subtitle2', whiteSpace: 'nowrap' }}>{r.meal}</TableCell>
            <TableCell>{r.name}</TableCell>
            {cells(r.now, r.next, 'g')}
          </TableRow>
        ))}
      />
    </>
  );
}
