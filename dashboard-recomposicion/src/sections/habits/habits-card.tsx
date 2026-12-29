'use client';

import type { Metric } from 'src/lib/habits';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { num } from 'src/lib/format';
import { todayISO } from 'src/lib/coach';
import { useProgress } from 'src/store/progress-context';
import { METRICS, habitRecord, reachesGoal } from 'src/lib/habits';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAccess } from 'src/auth/session';

import { HabitDialog } from './habit-dialog';

/** Número sin decimales de sobra: 2 l, 2,25 l */
export const metricValue = (metric: Metric, value: number) => {
  const { unit, decimals } = METRICS[metric];
  const digits = [0, 1, 2].find((d) => d === decimals || Number(value.toFixed(d)) === Number(value.toFixed(decimals)))!;
  return `${num(value, digits)}${metric === 'steps' ? '' : ` ${unit}`}`;
};

/** Hábitos de hoy frente a sus metas */
export function HabitsCard() {
  const { state, diet } = useProgress();
  const { food } = useAccess();
  const [open, setOpen] = useState(false);
  const day = habitRecord(state, diet, todayISO());
  return (
    <Card>
      <CardHeader
        title="Hábitos de hoy"
        action={<Button size="small" variant="soft" color="primary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setOpen(true)}>Registrar</Button>}
      />
      <Box sx={{ p: 3, gap: 2.5, display: 'flex', flexDirection: 'column' }}>
        {(Object.keys(METRICS) as Metric[]).map((metric) => {
          const { label, icon, color } = METRICS[metric];
          const value = day[metric];
          return (
            <Box key={metric} sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
              <Iconify icon={icon} width={28} sx={{ flexShrink: 0, color: `${color}.main` }} />
              <Box sx={{ flexGrow: 1 }}>
                <Box sx={{ mb: 1, gap: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography variant="subtitle2">{label}</Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>{value === undefined ? 'Sin apuntar' : metricValue(metric, value)} / {metricValue(metric, day.goals[metric])}</Typography>
                </Box>
                <LinearProgress variant="determinate" color={reachesGoal(day, metric) ? 'success' : color} value={Math.min(100, ((value ?? 0) / day.goals[metric]) * 100)} aria-label={label} sx={{ height: 6 }} />
              </Box>
            </Box>
          );
        })}
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
          <Label color={day.trained ? 'success' : 'default'}>{day.trained ? 'Ha entrenado' : 'Entreno sin apuntar'}</Label>
          {food && <Label color={day.menu ? 'success' : 'default'}>{day.menu ? 'Menú cumplido' : 'Menú sin completar'}</Label>}
        </Box>
      </Box>
      <HabitDialog open={open} onClose={() => setOpen(false)} />
    </Card>
  );
}
