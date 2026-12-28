'use client';

import type { Measurement } from 'src/types/progress';

import { useState } from 'react';

import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';

import { num, fDate, signed } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';
import { point, expectedWeights } from 'src/lib/projection';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { Page } from '../common/ui';
import { BodyKpis } from './body-kpis';
import { WeightChart } from './weight-chart';
import { DataTable } from '../common/data-table';
import { LineChart } from '../common/line-chart';
import { MeasurementRow } from './measurement-row';
import { DecisionCard } from '../common/decision-card';
import { MeasurementDialog } from '../common/measurement-dialog';

// ----------------------------------------------------------------------

export function ProgressView() {
  const { state, update, history } = useProgress();
  const [dialog, setDialog] = useState<{ edit?: Measurement } | null>(null);

  const start = history.find((m) => m.date >= state.phaseStart) ?? history[history.length - 1];
  const expected = expectedWeights(state.profile, state.phase, start.date, start.weight, 6);

  const handleDelete = (date: string) => {
    update((p) => ({ ...p, measurements: p.measurements.filter((m) => m.date !== date) }));
    toast.success('Medición borrada');
  };

  return (
    <Page
      title="Progreso quincenal"
      description="Mídete cada 15 días en las mismas condiciones. El panel compara las dos últimas mediciones y te propone el ajuste."
      action={
        <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setDialog({})}>
          Nueva medición
        </Button>
      }
    >
      <Stack spacing={3}>
        <BodyKpis />
        <DecisionCard />
        {state.adjustment !== 0 && (
          <Alert
            severity="info"
            variant="outlined"
            action={<Button size="small" color="inherit" onClick={() => update((p) => ({ ...p, adjustment: 0 }))}>Quitar ajuste</Button>}
          >
            Ahora mismo aplicas {signed(state.adjustment, 0)} kcal al día sobre el plan base.
          </Alert>
        )}
        <WeightChart />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <LineChart
              title="Masa magra estimada"
              subheader="Lo que quieres mantener o subir"
              unit="kg"
              color="secondary"
              markers={[true]}
              series={[{ name: 'Masa magra', data: history.filter((m) => m.lean !== null).map((m) => point(m.date, m.lean!)) }]}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <LineChart
              title="Cintura"
              subheader="La señal más fiable de que pierdes grasa"
              unit="cm"
              color="error"
              markers={[true]}
              series={[{ name: 'Cintura', data: history.map((m) => point(m.date, m.waist)) }]}
            />
          </Grid>
        </Grid>

        <DataTable
          paginate
          title="Mediciones"
          subheader="La grasa y la masa magra pueden fallar 3–4 puntos: mira la tendencia"
          minWidth={1040}
          headCells={[
            { id: 'date', label: 'Fecha' },
            { id: 'weight', label: 'Peso' },
            { id: 'waist', label: 'Cintura' },
            { id: 'neck', label: 'Cuello' },
            { id: 'fat', label: 'Grasa' },
            { id: 'lean', label: 'Magra' },
            { id: 'strength', label: 'Fuerza' },
            { id: 'lifts', label: 'Banca / sentadilla / remo (kg)' },
            { id: 'actions', width: 104 },
          ]}
          rows={[...history].reverse().map(({ fat, lean, ...m }) => (
            <MeasurementRow
              key={m.date}
              row={m}
              fat={fat}
              lean={lean}
              canDelete={history.length > 1}
              onEdit={() => setDialog({ edit: m })}
              onDelete={() => handleDelete(m.date)}
            />
          ))}
        />

        <DataTable
          title="Calendario de mediciones"
          subheader="Peso previsto en cada control de esta fase"
          headCells={[
            { id: 'check', label: 'Control' },
            { id: 'date', label: 'Fecha' },
            { id: 'weight', label: 'Peso previsto', align: 'right' },
            { id: 'change', label: 'Cambio', align: 'right' },
          ]}
          rows={expected.map((e, i) => (
            <TableRow hover key={e.date}>
              <TableCell sx={{ typography: 'subtitle2' }}>{i === 0 ? 'Inicio' : `Día ${i * 15}`}</TableCell>
              <TableCell>{fDate(e.date)}</TableCell>
              <TableCell align="right">{num(e.weight, 1)} kg</TableCell>
              <TableCell align="right">{i === 0 ? '—' : <Label color="info">{signed(e.weight - expected[0].weight)} kg</Label>}</TableCell>
            </TableRow>
          ))}
        />
      </Stack>
      <MeasurementDialog open={!!dialog} edit={dialog?.edit} onClose={() => setDialog(null)} />
    </Page>
  );
}
