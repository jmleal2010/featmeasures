'use client';

import type { Metric, HabitRecord } from 'src/lib/habits';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import { useTheme } from '@mui/material/styles';
import TableCell from '@mui/material/TableCell';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';

import { todayISO } from 'src/lib/coach';
import { useProgress } from 'src/store/progress-context';
import { num, fDate, addDays, parseISO } from 'src/lib/format';
import { METRICS, reachesGoal, removeHabit, currentGoals, habitRecords } from 'src/lib/habits';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Chart, useChart } from 'src/components/chart';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { useAccess } from 'src/auth/session';

import { Page } from '../common/ui';
import { metricValue } from './habits-card';
import { GoalsDialog } from './goals-dialog';
import { HabitDialog } from './habit-dialog';
import { AccentCard } from '../common/widgets';
import { DataTable } from '../common/data-table';

const METRIC_KEYS = Object.keys(METRICS) as Metric[];

// ----------------------------------------------------------------------

/** Registro diario del cliente. De aquí salen las insignias de hábitos. */
export function HabitsView() {
  const { client, state, diet, update } = useProgress();
  const { food } = useAccess();
  const [dialog, setDialog] = useState<'day' | 'goals' | null>(null);
  const [date, setDate] = useState<string>();
  const [deleting, setDeleting] = useState<string | null>(null);

  const records = habitRecords(state, diet);
  const goals = currentGoals(state);
  const today = todayISO();
  const week = records.filter((r) => r.date > addDays(today, -7));
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));

  const openDay = (day?: string) => {
    setDate(day);
    setDialog('day');
  };

  return (
    <Page
      title="Hábitos"
      description={`Lo que ${client.name} hace cada día frente a sus metas. Cada día cumplido suma para sus insignias.`}
      action={
        <Box sx={{ gap: 1.5, display: 'flex', flexWrap: 'wrap' }}>
          <Button variant="outlined" color="inherit" startIcon={<Iconify icon="solar:target-bold" />} onClick={() => setDialog('goals')}>Metas</Button>
          <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => openDay()}>Registrar día</Button>
        </Box>
      }
    >
      <Stack spacing={3}>
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' } }}>
          {METRIC_KEYS.map((metric) => {
            const { label, icon, color } = METRICS[metric];
            const values = week.flatMap((r) => r[metric] ?? []);
            const reached = week.filter((r) => reachesGoal(r, metric)).length;
            return (
              <AccentCard
                key={metric}
                icon={icon}
                color={color}
                label={`${label}, media de 7 días`}
                value={values.length ? metricValue(metric, values.reduce((a, b) => a + b, 0) / values.length) : '—'}
                detail={`Meta de ${metricValue(metric, goals[metric])} · cumplida ${reached} ${reached === 1 ? 'día' : 'días'}`}
              />
            );
          })}
          <AccentCard icon="solar:dumbbell-large-minimalistic-bold" color="error" label="Entrenos en 7 días" value={num(week.filter((r) => r.trained).length)} detail={food ? `Menú cumplido ${week.filter((r) => r.menu).length} de 7 días` : undefined} />
        </Box>

        {records.length > 0 && (
          <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(3, minmax(0, 1fr))' } }}>
            {METRIC_KEYS.map((metric) => <HabitChart key={metric} metric={metric} days={days} records={records} goal={goals[metric]} />)}
          </Box>
        )}

        <DataTable
          paginate
          title="Registro diario"
          minWidth={760}
          rowsPerPage={10}
          emptyText="Todavía no hay ningún día apuntado"
          headCells={[
            { id: 'date', label: 'Día' },
            ...METRIC_KEYS.map((metric) => ({ id: metric, label: METRICS[metric].label })),
            { id: 'trained', label: 'Entreno' },
            ...(food ? [{ id: 'menu', label: 'Menú' }] : []),
            { id: 'actions' },
          ]}
          rows={[...records].reverse().map((r) => (
            <TableRow hover key={r.date}>
              <TableCell sx={{ whiteSpace: 'nowrap', typography: 'subtitle2' }}>{fDate(r.date)}</TableCell>
              {METRIC_KEYS.map((metric) => (
                <TableCell key={metric} sx={{ whiteSpace: 'nowrap' }}>
                  {r[metric] === undefined ? '—' : (
                    <Box sx={{ gap: 0.75, display: 'inline-flex', alignItems: 'center' }}>
                      {metricValue(metric, r[metric]!)}
                      {reachesGoal(r, metric) && <Iconify icon="solar:check-circle-bold" width={18} aria-label="Meta cumplida" sx={{ color: 'success.main' }} />}
                    </Box>
                  )}
                </TableCell>
              ))}
              <TableCell>{r.trained ? <Label color="success">Hecho</Label> : '—'}</TableCell>
              {food && <TableCell>{r.menu ? <Label color="success">Cumplido</Label> : '—'}</TableCell>}
              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                <IconButton aria-label={`Editar ${fDate(r.date)}`} onClick={() => openDay(r.date)}><Iconify icon="solar:pen-bold" /></IconButton>
                <IconButton color="error" aria-label={`Borrar ${fDate(r.date)}`} onClick={() => setDeleting(r.date)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
              </TableCell>
            </TableRow>
          ))}
        />
      </Stack>

      <HabitDialog open={dialog === 'day'} date={date} onClose={() => setDialog(null)} />
      <GoalsDialog open={dialog === 'goals'} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Borrar día"
        content={deleting && `Se borrará lo apuntado el ${fDate(deleting)}, también las comidas marcadas. Las insignias que dependan de ese día pueden cambiar.`}
        action={
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              update((prev) => removeHabit(prev, deleting!));
              setDeleting(null);
              toast.success('Día borrado');
            }}
          >
            Borrar
          </Button>
        }
      />
    </Page>
  );
}

// ----------------------------------------------------------------------

type HabitChartProps = { metric: Metric; days: string[]; records: HabitRecord[]; goal: number };

function HabitChart({ metric, days, records, goal }: HabitChartProps) {
  const theme = useTheme();
  const { label, color } = METRICS[metric];
  const values = days.map((day) => records.find((r) => r.date === day)?.[metric] ?? null);
  // Escala con números redondos y algo de aire por encima de la meta
  const round = { steps: 4000, water: 2, sleep: 4 }[metric];
  const max = Math.ceil((Math.max(goal, ...values.map((v) => v ?? 0)) * 1.05) / round) * round;
  const options = useChart({
    colors: [theme.palette[color].main],
    stroke: { width: 0 },
    plotOptions: { bar: { columnWidth: '56%' } },
    xaxis: { categories: days.map((day) => parseISO(day).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })), tickAmount: 5 },
    yaxis: { min: 0, max, tickAmount: 4, labels: { formatter: (value: number) => num(value, metric === 'steps' ? 0 : 1) } },
    annotations: { yaxis: [{ y: goal, strokeDashArray: 4, borderColor: theme.palette.text.secondary }] },
    tooltip: { y: { formatter: (value: number) => (value == null ? 'Sin apuntar' : metricValue(metric, value)) } },
  });
  return (
    <Card>
      <CardHeader title={label} subheader={`Últimos 14 días · la línea es su meta, ${metricValue(metric, goal)}`} />
      <Chart type="bar" series={[{ name: label, data: values }]} options={options} slotProps={{ loading: { p: 2.5 } }} sx={{ pl: 1, py: 2.5, pr: 2.5, height: 260 }} />
    </Card>
  );
}
