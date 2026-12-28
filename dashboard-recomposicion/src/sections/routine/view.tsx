'use client';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import AlertTitle from '@mui/material/AlertTitle';

import { PLAN } from 'src/lib/plan';
import { toISO, daysBetween } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';

import { Label } from 'src/components/label';

import { Page } from '../common/ui';
import { DataTable } from '../common/data-table';

const dayColor = (name: string) =>
  name.startsWith('Empuje') ? 'primary' : name.startsWith('Tirón') ? 'secondary' : 'warning';

const EFFORT = ['3 repeticiones en reserva', '2 en reserva', '2 en reserva', '1–2 en reserva', '1–2 en reserva', 'Descarga: la mitad de series'];

export function RoutineView() {
  const { state } = useProgress();
  const elapsed = daysBetween(state.planStart, toISO(new Date()));
  const week = elapsed < 0 ? 0 : Math.floor(elapsed / 7) % 6;
  return (
    <Page title="Rutina de 6 días" description="Dos vueltas a la semana de empuje, tirón y pierna. El domingo descansas.">
      <Alert severity="info" sx={{ mb: 3 }}>
        <AlertTitle>{elapsed < 0 ? 'Empiezas por la semana 1' : `Semana ${week + 1} de 6`}: {EFFORT[week]}</AlertTitle>
        Cuando llegues al máximo de repeticiones en todas las series, sube el peso. En definición, el objetivo es no perder fuerza.
      </Alert>
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, '& > *': { minWidth: 0 } }}>
        {PLAN.routine.map((d) => (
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
