'use client';

import type { Progression, ProgressionMethod } from 'src/types/routine';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';

import { progressionOf } from 'src/lib/workouts';
import { progressionSchema } from 'src/store/repository';
import { useProgress } from 'src/store/progress-context';
import { METHODS, DEFAULT_PROGRESSION } from 'src/lib/progression';

import { NumberInput } from 'src/components/number-input';

// ----------------------------------------------------------------------

export const progressionOk = (value?: Progression) => !value || progressionSchema.safeParse(value).success;

type Props = {
  value?: Progression;
  label?: string;
  /** Permite dejarlo como diga el cliente */
  inherit?: boolean;
  onChange: (value: Progression | undefined) => void;
};

/** Método y sus datos. Los números se validan fuera, con `progressionOk`. */
export function ProgressionFields({ value, inherit, label = 'Método', onChange }: Props) {
  const wrong = (key: 'step' | 'percent' | 'rir') => !!value && !progressionSchema.shape[key].safeParse(value[key]).success;
  const number = (key: 'step' | 'percent' | 'rir', caption: string, name: string, limits: { min: number; max: number; step: number }) =>
    value && (
      <NumberInput
        {...limits}
        label={name}
        captionText={caption}
        value={value[key]}
        error={wrong(key)}
        helperText={wrong(key) ? `De ${String(limits.min).replace('.', ',')} a ${limits.max}` : undefined}
        onChange={(_, next) => onChange({ ...value, [key]: next as number })}
      />
    );
  return (
    <Box sx={{ gap: 2, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr 136px 136px' }, '& > *': { minWidth: 0 } }}>
      <TextField
        select
        label={label}
        value={value?.method ?? 'inherit'}
        helperText={value && METHODS[value.method].description}
        onChange={(e) => onChange(e.target.value === 'inherit' ? undefined : { ...(value ?? DEFAULT_PROGRESSION), method: e.target.value as ProgressionMethod })}
        sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
      >
        {inherit && <MenuItem value="inherit">La del cliente</MenuItem>}
        {(Object.keys(METHODS) as ProgressionMethod[]).map((m) => <MenuItem key={m} value={m}>{METHODS[m].label}</MenuItem>)}
      </TextField>
      {number('step', value?.method === 'percent' ? 'redondeo' : 'subida, kg', 'Kilos de cada subida', { min: 0.25, max: 20, step: 0.25 })}
      {value?.method === 'percent' && number('percent', '% del 1RM', 'Porcentaje del 1RM', { min: 30, max: 100, step: 2.5 })}
      {value?.method === 'rir' && number('rir', 'RIR', 'RIR objetivo', { min: 0, max: 5, step: 1 })}
    </Box>
  );
}

/** Cómo progresan los pesos de este cliente. Se guarda al cambiarlo. */
export function ProgressionCard() {
  const { client, state, update } = useProgress();
  const [draft, setDraft] = useState(progressionOf(state));
  const change = (next?: Progression) => {
    if (!next) return;
    setDraft(next);
    // A medio escribir puede no valer: lo guardado sigue siendo lo último correcto
    if (progressionOk(next)) update((prev) => ({ ...prev, progression: next }));
  };
  return (
    <Card>
      <CardHeader title="Progresión de pesos" subheader={`Cómo se calcula el próximo peso de ${client.name}. En el editor puedes poner otra a un ejercicio.`} />
      <Box sx={{ p: 3 }}><ProgressionFields value={draft} onChange={change} /></Box>
    </Card>
  );
}
