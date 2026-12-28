'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { num } from 'src/lib/format';
import { activityFactor } from 'src/lib/nutrition';

import { NumberInput } from 'src/components/number-input';

// ----------------------------------------------------------------------

// Rangos de la FAO/OMS (2001): 1,40-1,69 vida sedentaria o ligera, 1,70-1,99 activa
const BASES = [
  { value: 1.4, label: 'Sentado casi todo el día' },
  { value: 1.55, label: 'De pie o andando a ratos' },
  { value: 1.85, label: 'Trabajo físico' },
];

// Compendium of Physical Activities (2024)
const INTENSITIES = [
  { value: 3.5, label: 'Moderada (3,5 MET)' },
  { value: 5, label: 'Alta (5 MET)' },
  { value: 6, label: 'Muy alta (6 MET)' },
];

type Props = { bmr: number; weight: number; days: number; onApply: (factor: number) => void };

export function ActivityCard({ bmr, weight, days, onApply }: Props) {
  const [base, setBase] = useState(1.4);
  const [met, setMet] = useState(5);
  const [minutes, setMinutes] = useState<number | null>(75);
  const valid = minutes !== null && minutes >= 0 && minutes <= 240;
  const factor = valid
    ? Math.min(2.2, Math.round(activityFactor(bmr, weight, base, days, minutes, met) * 100) / 100)
    : null;

  return (
    <Card>
      <CardHeader title="Factor de actividad" subheader="Suma el día a día y los entrenos" />
      <Stack spacing={2} sx={{ p: 3 }}>
        <TextField select label="Fuera del gimnasio" value={base} onChange={(e) => setBase(Number(e.target.value))}>
          {BASES.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
        </TextField>
        <TextField select label="Intensidad del entreno" value={met} onChange={(e) => setMet(Number(e.target.value))}>
          {INTENSITIES.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
        </TextField>
        <div>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Duración del entreno</Typography>
          <NumberInput
            label="Duración del entreno"
            min={0}
            max={240}
            step={5}
            captionText="minutos"
            value={minutes}
            error={!valid}
            helperText={valid ? undefined : 'Entre 0 y 240'}
            onChange={(_, value) => setMinutes(value)}
          />
        </div>
        <Box sx={{ gap: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h4">{factor === null ? '—' : num(factor, 2)}</Typography>
          <Button variant="outlined" disabled={factor === null} onClick={() => factor !== null && onApply(factor)}>
            Usar este factor
          </Button>
        </Box>
      </Stack>
    </Card>
  );
}
