'use client';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import AlertTitle from '@mui/material/AlertTitle';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { WEEKDAYS } from 'src/lib/coach';
import { PLAN, trainsOn } from 'src/lib/plan';
import { toISO, daysBetween } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';

import { Label } from 'src/components/label';

import { Page } from '../common/ui';
import { DataTable } from '../common/data-table';

const dayColor = (name: string) =>
  name.startsWith('Empuje') ? 'primary' : name.startsWith('Tirón') ? 'secondary' : 'warning';

const EFFORT = ['3 repeticiones en reserva', '2 en reserva', '2 en reserva', '1–2 en reserva', '1–2 en reserva', 'Descarga: la mitad de series'];

export function RoutineView() {
  const { state, update } = useProgress();
  const days = state.routineDays ?? [0, 1, 2, 3, 4, 5];
  const setDays = (next: number[]) =>
    next.length > 0 &&
    update((prev) => ({ ...prev, routineDays: [...next].sort(), profile: { ...prev.profile, trainingDays: next.length } }));
  const sessions = PLAN.routine.filter((_, i) => trainsOn(state, i));
  const elapsed = daysBetween(state.planStart, toISO(new Date()));
  const week = elapsed < 0 ? 0 : Math.floor(elapsed / 7) % 6;
  return (
    <Page title="Rutina" description={`${sessions.length} ${sessions.length === 1 ? 'sesión' : 'sesiones'} por semana para este cliente. El resto de días descansa y come como día de descanso.`}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>Días de entreno</Typography>
      <ToggleButtonGroup color="primary" value={days} onChange={(_, value) => setDays(value)} aria-label="Días de entreno" sx={{ mb: 3, flexWrap: 'wrap' }}>
        {WEEKDAYS.slice(0, 6).map((label, i) => <ToggleButton key={label} value={i}>{label}</ToggleButton>)}
      </ToggleButtonGroup>
      <Alert severity="info" sx={{ mb: 3 }}>
        <AlertTitle>{elapsed < 0 ? 'Empieza por la semana 1' : `Semana ${week + 1} de 6`}: {EFFORT[week]}</AlertTitle>
        Al llegar al máximo de repeticiones en todas las series, toca subir el peso. En definición, el objetivo es no perder fuerza.
      </Alert>
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, '& > *': { minWidth: 0 } }}>
        {sessions.map((d) => (
          <DataTable
            key={d.day}
            minWidth={440}
            title={`${d.day}: ${d.name}`}
            subheader={`${d.exercises.length} ejercicios`}
            action={<Label color={dayColor(d.name)}>{d.exercises.reduce((a, e) => a + e.sets, 0)} series</Label>}
            headCells={[
              { id: 'exercise', label: 'Ejercicio' },
              { id: 'muscle', label: 'Músculo' },
              { id: 'sets', label: 'Series × reps', align: 'right' },
            ]}
            rows={d.exercises.map((e) => (
              <TableRow hover key={e.name}>
                <TableCell sx={{ typography: 'subtitle2' }}>{e.name}</TableCell>
                <TableCell><Label color={dayColor(d.name)}>{e.muscle}</Label></TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{e.sets} × {e.reps}</TableCell>
              </TableRow>
            ))}
          />
        ))}
      </Box>
    </Page>
  );
}
