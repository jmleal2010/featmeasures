'use client';

// Widgets del panel Booking de Minimals (sections/overview/booking), con los datos del negocio.

import type { PaletteColorKey } from 'src/theme/core';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import { useTheme, alpha as hexAlpha } from '@mui/material/styles';

import { fCurrency } from 'src/utils/format-number';

import { num } from 'src/lib/format';

import { Chart, useChart, ChartSelect, ChartLegends } from 'src/components/chart';

// ----------------------------------------------------------------------

type StatisticsProps = { title: string; subheader?: string; series: { name: string; categories: string[]; paid: number[]; unpaid: number[] }[] };

/** BookingStatistics */
export function BillingChart({ title, subheader, series }: StatisticsProps) {
  const theme = useTheme();
  const [selected, setSelected] = useState(series[0].name);
  const current = series.find((s) => s.name === selected) ?? series[0];
  const total = (list: number[]) => fCurrency(list.reduce((a, b) => a + b, 0));

  const options = useChart({
    chart: { stacked: true },
    colors: [theme.palette.primary.dark, hexAlpha(theme.palette.warning.main, 0.72)],
    stroke: { width: 0 },
    plotOptions: { bar: { columnWidth: '40%' } },
    xaxis: { categories: current.categories },
    yaxis: { labels: { formatter: (value: number) => fCurrency(value, { maximumFractionDigits: 0 }) } },
    tooltip: { y: { formatter: (value: number) => fCurrency(value) } },
  });

  return (
    <Card>
      <CardHeader
        title={title}
        subheader={subheader}
        action={series.length > 1 && <ChartSelect options={series.map((s) => s.name)} value={selected} onChange={setSelected} />}
        sx={{ mb: 3 }}
      />
      <ChartLegends colors={options?.colors} labels={['Cobrado', 'Sin cobrar']} values={[total(current.paid), total(current.unpaid)]} sx={{ px: 3, gap: 3 }} />
      <Chart
        key={selected}
        type="bar"
        series={[{ name: 'Cobrado', data: current.paid }, { name: 'Sin cobrar', data: current.unpaid }]}
        options={options}
        slotProps={{ loading: { p: 2.5 } }}
        sx={{ pl: 1, py: 2.5, pr: 2.5, height: 320 }}
      />
    </Card>
  );
}

// ----------------------------------------------------------------------

type DonutProps = { title: string; data: { label: string; value: number; color: PaletteColorKey | null }[]; action?: React.ReactNode };

/** BookingAvailable */
export function PlansWidget({ title, data, action }: DonutProps) {
  const theme = useTheme();
  const colors = data.map((d) => (d.color ? theme.palette[d.color].main : theme.palette.grey[500]));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const options = useChart({
    chart: { sparkline: { enabled: true } },
    colors,
    labels: data.map((d) => d.label),
    stroke: { width: 0 },
    tooltip: { y: { formatter: (v: number) => `${num(v)}`, title: { formatter: (name: string) => name } } },
    plotOptions: { pie: { donut: { size: '72%', labels: { value: { formatter: (v: number | string) => num(Number(v)) }, total: { label: 'Clientes', formatter: () => num(total) } } } } },
  });
  return (
    <Card>
      <CardHeader title={title} action={action} />
      <Chart type="donut" series={data.map((d) => d.value)} options={options} sx={{ my: 4, mx: 'auto', width: 220, height: 220 }} />
      <Box component="ul" sx={{ m: 0, p: 3, pt: 0, gap: 2, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
        {data.map((d, i) => (
          <Box component="li" key={d.label} sx={{ gap: 1, display: 'flex', alignItems: 'center', typography: 'subtitle2' }}>
            <Box sx={{ width: 16, height: 16, borderRadius: 0.75, bgcolor: colors[i] }} />
            <Box sx={{ flexGrow: 1, color: 'text.secondary' }}>{d.label}</Box>
            {num(d.value)}
          </Box>
        ))}
      </Box>
    </Card>
  );
}
