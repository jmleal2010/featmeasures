'use client';

import Grid from '@mui/material/Grid';

import { num, fDate } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';

import { KpiCard } from '../common/widgets';

const KPIS = [
  { key: 'weight', title: 'Peso', unit: 'kg', icon: 'weight', color: 'primary' },
  { key: 'lean', title: 'Masa magra', unit: 'kg', icon: 'muscle', color: 'secondary' },
  { key: 'fat', title: 'Grasa corporal', unit: '%', icon: 'fat', color: 'warning' },
  { key: 'waist', title: 'Cintura', unit: 'cm', icon: 'waist', color: 'error' },
] as const;

/** `compact`: dos por fila, para la ventana lateral */
export function BodyKpis({ compact }: { compact?: boolean }) {
  const { history, latest } = useProgress();
  return (
    <Grid container spacing={{ xs: 2, sm: 3 }}>
      {KPIS.map(({ key, title, unit, icon, color }) => {
        const value = latest[key];
        return (
          <Grid key={key} size={compact ? 6 : { xs: 6, md: 3 }}>
            <KpiCard
              title={title}
              icon={icon}
              color={color}
              unit={unit}
              value={value === null ? '—' : `${num(value, 1)} ${unit}`}
              detail={history.length > 1 ? `Desde el ${fDate(history[0].date)}` : 'Medición inicial'}
              history={history.flatMap((m) => {
                const v = m[key];
                return v === null ? [] : [{ label: fDate(m.date), value: v }];
              })}
            />
          </Grid>
        );
      })}
    </Grid>
  );
}
