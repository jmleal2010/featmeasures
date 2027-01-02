'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

import { parseISO } from 'src/lib/format';
import { strengthHistory } from 'src/lib/workouts';
import { useProgress } from 'src/store/progress-context';

import { kg } from './next-weight';
import { LineChart } from '../common/line-chart';

// ----------------------------------------------------------------------

/** Cómo va la fuerza en cada ejercicio. Sale con dos días registrados del mismo ejercicio. */
export function StrengthCard() {
  const { state } = useProgress();
  const list = strengthHistory(state.workouts);
  const [picked, setPicked] = useState('');
  const current = list.find((e) => e.name === picked) ?? list[0];
  if (!current) return null;

  const at = (date: string) => parseISO(date).getTime();
  const { points } = current;
  const change = points[points.length - 1].weight - points[0].weight;
  const estimated = points.filter((p) => p.max !== null).map((p) => ({ x: at(p.date), y: Math.round(p.max! * 10) / 10 }));
  return (
    <LineChart
      title="Fuerza por ejercicio"
      subheader={`${change === 0 ? 'Mismo peso' : `${change > 0 ? '+' : '−'}${kg(Math.abs(change))}`} desde el primer registro`}
      action={
        <Box sx={{ width: { xs: 168, sm: 280 } }}>
          <TextField select fullWidth size="small" label="Ejercicio" value={current.name} onChange={(e) => setPicked(e.target.value)}>
            {list.map((e) => <MenuItem key={e.name} value={e.name}>{e.name}</MenuItem>)}
          </TextField>
        </Box>
      }
      unit="kg"
      minRange={10}
      dashed={[false, true]}
      markers={[true, true]}
      series={[{ name: 'Mejor peso', data: points.map((p) => ({ x: at(p.date), y: p.weight })) }, ...(estimated.length > 1 ? [{ name: '1RM estimado', data: estimated }] : [])]}
    />
  );
}
