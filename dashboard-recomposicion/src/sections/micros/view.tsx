'use client';

import type { Status } from 'src/lib/micros';
import type { Nutrient } from 'src/types/plan';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Link from '@mui/material/Link';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import LinearProgress from '@mui/material/LinearProgress';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { WEEKDAYS } from 'src/lib/coach';
import { adaptedWeek } from 'src/lib/plan';
import { useCoach } from 'src/store/coach-context';
import { CIQUAL, CIQUAL_URL } from 'src/lib/ciqual';
import { num, toISO, daysBetween } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';
import { capital, NUTRIENTS, nutrientsOf, NUTRIENT_KEYS } from 'src/lib/food';
import { intakeOf, statusOf, ENOUGH_DATA, referenceOf } from 'src/lib/micros';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { NumberInput } from 'src/components/number-input';
import { EmptyContent } from 'src/components/empty-content';

import { Page } from '../common/ui';
import { DataTable } from '../common/data-table';

// ----------------------------------------------------------------------

const STATUS: Record<Status, { label: string; color: 'success' | 'warning' | 'error' | 'default' }> = {
  ok: { label: 'Bien', color: 'success' },
  low: { label: 'Por debajo', color: 'warning' },
  high: { label: 'Por encima', color: 'error' },
  unknown: { label: 'Faltan datos', color: 'default' },
  none: { label: 'Sin referencia', color: 'default' },
};

const show = (value: number, nutrient: Nutrient) => `${num(value, value < 20 && !Number.isInteger(value) ? 1 : 0)} ${NUTRIENTS[nutrient].unit}`;

export function MicrosView() {
  const { state: coach, update: updateCoach } = useCoach();
  if (!coach.nutritionist) {
    return (
      <Page title="Micronutrientes">
        <EmptyContent
          filled
          title="Esta pantalla es del modo nutricionista"
          description="Actívalo para analizar los micronutrientes de los menús. Puedes apagarlo desde tu cuenta, arriba a la derecha."
          action={<Button variant="contained" onClick={() => updateCoach((prev) => ({ ...prev, nutritionist: true }))} sx={{ mt: 3 }}>Activar modo nutricionista</Button>}
          sx={{ py: 8 }}
        />
      </Page>
    );
  }
  return <Analysis />;
}

function Analysis() {
  const { client, state, target, diet } = useProgress();
  const elapsed = daysBetween(state.planStart, toISO(new Date()));
  const [week, setWeek] = useState(elapsed >= 0 ? Math.floor((elapsed % 35) / 7) : 0);
  const [day, setDay] = useState(-1); // -1: media de la semana
  const [editing, setEditing] = useState<Nutrient | null>(null);

  const { rows, missing } = useMemo(() => {
    const portions = adaptedWeek(state, target, diet, week).map((d) => d.meals.flatMap((m) => m.items.flatMap((i) => i.foods)));
    const days = day < 0 ? portions : [portions[day]];
    const keys = [...new Set(days.flat().map(([key]) => key))];
    const extras = new Map(keys.map((key) => [key, nutrientsOf(key, diet.foods[key]).extra]));
    const list = NUTRIENT_KEYS.map((nutrient) => {
      const reference = { ...referenceOf(nutrient, state.profile) };
      const custom = state.nutrientGoals?.[nutrient];
      if (custom !== undefined) reference.target = custom;
      const intake = intakeOf(nutrient, days, (key) => extras.get(key)?.[nutrient]);
      return { nutrient, reference, intake, custom: custom !== undefined, status: statusOf(intake, reference) };
    });
    // Sin ningún mineral ni vitamina: los que más tapan huecos si se les busca equivalente
    const empty = keys.filter((key) => !NUTRIENT_KEYS.slice(4).some((n) => extras.get(key)?.[n] !== undefined));
    return { rows: list, missing: empty };
  }, [state, target, diet, week, day]);

  const count = (status: Status) => rows.filter((r) => r.status === status).length;

  return (
    <Page
      title="Micronutrientes"
      description={`Lo que aporta el menú de ${client.name} frente a lo recomendado para su sexo y edad. Es orientativo: no es un diagnóstico ni sustituye a una analítica.`}
    >
      <Tabs value={week} onChange={(_, v) => setWeek(v)} variant="scrollable" aria-label="Semana" sx={{ mb: 2 }}>
        {diet.weeks.map((_, i) => <Tab key={i} label={`Semana ${i + 1}`} />)}
      </Tabs>
      <Tabs value={day} onChange={(_, v) => setDay(v)} variant="scrollable" aria-label="Día" sx={{ mb: 3 }}>
        <Tab value={-1} label="Media semanal" />
        {WEEKDAYS.map((label, i) => <Tab key={label} value={i} label={label} />)}
      </Tabs>

      <Stack spacing={3}>
        {day >= 0 && <Alert severity="info">Un día suelto puede quedarse corto sin que importe: para valorar el menú, mira la media semanal.</Alert>}
        {missing.length > 0 && (
          <Alert severity="warning" action={<Button color="inherit" size="small" component={RouterLink} href={paths.client(client.id).foods}>Ver alimentos</Button>}>
            Sin micronutrientes: {missing.map((key) => diet.foods[key].name).join(', ')}. Edítalos y elige su equivalente en CIQUAL, o copia los de su etiqueta.
          </Alert>
        )}

        <DataTable
          title={day < 0 ? `Media diaria de la semana ${week + 1}` : `${WEEKDAYS[day]}, semana ${week + 1}`}
          subheader={`«Faltan datos»: se conoce menos del ${ENOUGH_DATA * 100} % del menú en gramos, así que no se puede decir que se quede corto.`}
          action={
            <Box sx={{ gap: 0.75, display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {(['ok', 'low', 'high', 'unknown'] as const).filter(count).map((s) => <Label key={s} color={STATUS[s].color}>{count(s)} {STATUS[s].label.toLowerCase()}</Label>)}
            </Box>
          }
          minWidth={960}
          headCells={[
            { id: 'nutrient', label: 'Nutriente' },
            { id: 'amount', label: 'Aporta', align: 'right' },
            { id: 'target', label: 'Objetivo', align: 'right' },
            { id: 'percent', label: 'Del objetivo', width: 160 },
            { id: 'status', label: 'Estado' },
            { id: 'coverage', label: 'Con datos', align: 'right' },
            { id: 'sources', label: 'Lo que más aporta' },
          ]}
          rows={rows.map(({ nutrient, reference, intake, status, custom }) => {
            const { label } = NUTRIENTS[nutrient];
            const percent = reference.target && intake.coverage ? (intake.amount / reference.target) * 100 : null;
            const color = STATUS[status].color === 'default' ? 'inherit' : (STATUS[status].color as 'success' | 'warning' | 'error');
            return (
              <TableRow hover key={nutrient}>
                <TableCell sx={{ typography: 'subtitle2', whiteSpace: 'nowrap' }}>{label}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{intake.coverage ? show(intake.amount, nutrient) : '—'}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {reference.target ? `${reference.max ? 'Máx. ' : ''}${show(reference.target, nutrient)}` : '—'}
                  <Tooltip title={custom ? 'Puesto a mano' : 'Cambiar para este cliente'}>
                    <IconButton size="small" aria-label={`Cambiar el objetivo de ${label}`} onClick={() => setEditing(nutrient)} color={custom ? 'primary' : 'default'} sx={{ ml: 0.5 }}><Iconify width={16} icon="solar:pen-bold" /></IconButton>
                  </Tooltip>
                  {reference.limit && <Typography variant="caption" component="p" sx={{ color: 'text.disabled' }}>Tolerable: {show(reference.limit, nutrient)}</Typography>}
                </TableCell>
                <TableCell>
                  {percent !== null && (
                    <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
                      <LinearProgress variant="determinate" color={color} value={Math.min(100, percent)} aria-label={`${label}: ${num(percent)} % del objetivo`} sx={{ flexGrow: 1 }} />
                      <Typography variant="caption">{num(percent)} %</Typography>
                    </Box>
                  )}
                </TableCell>
                <TableCell><Label color={STATUS[status].color}>{STATUS[status].label}</Label></TableCell>
                <TableCell align="right">{num(intake.coverage * 100)} %</TableCell>
                <TableCell sx={{ minWidth: 220 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {intake.sources.slice(0, 3).map((s) => `${capital(diet.foods[s.key].name)} (${show(s.amount, nutrient)})`).join(', ') || '—'}
                  </Typography>
                </TableCell>
              </TableRow>
            );
          })}
        />

        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Composición: <Link href={CIQUAL_URL} target="_blank" rel="noopener">{CIQUAL}</Link> (Anses, CC BY 4.0) y etiquetas. No se descuenta lo que se pierde al cocinar.
          Objetivos y máximos: valores de la <Link href="https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values" target="_blank" rel="noopener">EFSA</Link> para adultos, sin embarazo ni lactancia.
          El hierro en mujeres cambia a los 51 años, porque depende de la menopausia, y el zinc es el de una dieta con algo de integral y legumbre: ajústalos si no es su caso.
        </Typography>
      </Stack>

      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="xs">
        {editing && <GoalForm nutrient={editing} onClose={() => setEditing(null)} />}
      </Dialog>
    </Page>
  );
}

function GoalForm({ nutrient, onClose }: { nutrient: Nutrient; onClose: () => void }) {
  const { client, state, update } = useProgress();
  const { label, unit } = NUTRIENTS[nutrient];
  const { target, max } = referenceOf(nutrient, state.profile);
  const custom = state.nutrientGoals?.[nutrient];
  const [value, setValue] = useState<number | null>(custom ?? target ?? null);
  const ok = value !== null && value > 0 && value <= 100000;

  const save = (next: number | null) => {
    update((prev) => {
      const goals = { ...prev.nutrientGoals };
      if (next === null) delete goals[nutrient];
      else goals[nutrient] = next;
      return { ...prev, nutrientGoals: goals };
    });
    toast.success('Objetivo guardado');
    onClose();
  };

  return (
    <>
      <DialogTitle>{max ? 'Máximo' : 'Objetivo'} de {label.toLowerCase()}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
          Al día, solo para {client.name}. {target ? `El de la EFSA es ${show(target, nutrient)}.` : 'La EFSA no da una cifra.'}
        </Typography>
        <NumberInput label={`Objetivo de ${label}`} captionText={unit} max={100000} step={target && target >= 100 ? 10 : 0.5} value={value} onChange={(_, next) => setValue(next)} />
      </DialogContent>
      <DialogActions>
        {custom !== undefined && <Button color="inherit" onClick={() => save(null)}>{target ? 'Usar el de la EFSA' : 'Quitar'}</Button>}
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!ok} onClick={() => save(value)}>Guardar</Button>
      </DialogActions>
    </>
  );
}
