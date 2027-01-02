'use client';

import type { PaletteColorKey } from 'src/theme/core';

import Card from '@mui/material/Card';
import { useTheme } from '@mui/material/styles';
import CardHeader from '@mui/material/CardHeader';

import { num } from 'src/lib/format';

import { Chart, useChart } from 'src/components/chart';

// ----------------------------------------------------------------------

export type LineSeries = { name: string; data: { x: number; y: number }[] };

type Props = {
  title: string;
  subheader?: string;
  action?: React.ReactNode;
  unit: string;
  series: LineSeries[];
  dashed?: boolean[];
  markers?: boolean[];
  height?: number;
  minRange?: number;
  color?: PaletteColorKey;
};

export function LineChart({
  title,
  subheader,
  action,
  unit,
  series,
  dashed = [],
  markers = [],
  height = 300,
  minRange = 4,
  color = 'primary',
}: Props) {
  const theme = useTheme();
  const values = series.flatMap((s) => s.data.map((d) => d.y));
  const middle = (Math.min(...values) + Math.max(...values)) / 2;
  const half = Math.max(minRange, (Math.max(...values) - Math.min(...values)) * 1.2) / 2;

  const options = useChart({
    colors: [theme.palette[color].main, theme.palette.warning.main],
    fill: { type: 'gradient' },
    stroke: { width: 3, curve: 'monotoneCubic', dashArray: series.map((_, i) => (dashed[i] ? 6 : 0)) },
    markers: { size: series.map((_, i) => (markers[i] ? 5 : 0)), strokeWidth: 2 },
    legend: { show: series.length > 1 },
    xaxis: {
      type: 'datetime',
      labels: {
        datetimeUTC: false,
        hideOverlappingLabels: true,
        formatter: (_value, timestamp) =>
          new Date(Number(timestamp)).toLocaleDateString('es-ES', { month: 'short', year: '2-digit', ...(spanDays(series) < 400 && { day: 'numeric' }) }),
      },
      tooltip: { enabled: false },
    },
    yaxis: {
      min: Math.floor(middle - half),
      max: Math.ceil(middle + half),
      tickAmount: 4,
      labels: { formatter: (value: number) => (value == null ? '' : num(value, 1)) },
    },
    tooltip: {
      shared: true,
      intersect: false,
      x: { formatter: (value: number) => new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) },
      y: { formatter: (value: number) => (value == null ? '—' : `${num(value, 1)} ${unit}`) },
    },
  });

  return (
    <Card sx={{ height: 1 }}>
      <CardHeader title={title} subheader={subheader} action={action} />
      <Chart type="area" series={series} options={options} slotProps={{ loading: { p: 2.5 } }} sx={{ pl: 1, py: 2, pr: 2.5, height }} />
    </Card>
  );
}

function spanDays(series: LineSeries[]) {
  const xs = series.flatMap((s) => s.data.map((d) => d.x));
  return (Math.max(...xs) - Math.min(...xs)) / 86400000;
}
