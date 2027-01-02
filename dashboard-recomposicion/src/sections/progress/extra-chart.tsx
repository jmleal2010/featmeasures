'use client';

import type { Measurement } from 'src/types/progress';

import { useState } from 'react';

import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

import { point } from 'src/lib/projection';
import { EXTRAS, foldSum } from 'src/lib/extra-measures';
import { useProgress } from 'src/store/progress-context';

import { LineChart } from '../common/line-chart';

/** Evolución de las medidas opcionales. Solo sale si hay alguna. */
export function ExtraChart() {
  const { history } = useProgress();
  const [picked, setPicked] = useState('');
  const line = (value: (extra: Measurement['extra']) => number | null | undefined) =>
    history.flatMap((m) => {
      const v = value(m.extra);
      return v == null ? [] : [point(m.date, v)];
    });
  const options = [
    ...EXTRAS.map(({ key, label, unit }) => ({ key: key as string, label, unit, data: line((extra) => extra?.[key]) })),
    { key: 'sum', label: 'Suma de los 6 pliegues', unit: 'mm', data: line(foldSum) },
  ].filter((o) => o.data.length);
  const option = options.find((o) => o.key === picked) ?? options[0];
  if (!option) return null;
  return (
    <LineChart
      title="Más medidas"
      subheader="Solo seguimiento: no entran en ningún cálculo"
      unit={option.unit}
      color="info"
      markers={[true]}
      series={[{ name: option.label, data: option.data }]}
      action={
        <TextField select size="small" label="Medida" value={option.key} onChange={(e) => setPicked(e.target.value)} sx={{ width: { xs: 150, sm: 220 } }}>
          {options.map((o) => <MenuItem key={o.key} value={o.key}>{o.label}</MenuItem>)}
        </TextField>
      }
    />
  );
}
