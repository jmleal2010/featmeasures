'use client';

// Widgets del panel Booking de Minimals (sections/overview/booking), con los datos del negocio.

import type { CardProps } from '@mui/material/Card';
import type { PaletteColorKey } from 'src/theme/core';

import { useState } from 'react';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import CardHeader from '@mui/material/CardHeader';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme, alpha as hexAlpha } from '@mui/material/styles';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import { fPercent, fCurrency } from 'src/utils/format-number';

import { num } from 'src/lib/format';
import { CONFIG } from 'src/global-config';

import { Iconify } from 'src/components/iconify';
import { SvgColor } from 'src/components/svg-color';
import { Chart, useChart, ChartSelect, ChartLegends } from 'src/components/chart';

// ----------------------------------------------------------------------

type SummaryProps = CardProps & { title: string; value: string; detail: string; tone?: PaletteColorKey; icon: React.ReactElement };

/** BookingWidgetSummary */
export function SummaryWidget({ title, value, detail, tone, icon, ...other }: SummaryProps) {
  return (
    <Card sx={{ p: 2, pl: 3, height: 1, display: 'flex', alignItems: 'center' }} {...other}>
      <Box sx={{ flexGrow: 1 }}>
        <Box sx={{ color: 'text.secondary', typography: 'subtitle2' }}>{title}</Box>
        <Box sx={{ my: 1.5, typography: 'h3' }}>{value}</Box>
        <Box sx={[{ typography: 'subtitle2', color: 'text.secondary' }, !!tone && ((theme) => ({ ...theme.mixins.readableColor(theme, tone) }))]}>{detail}</Box>
      </Box>
      <Box sx={{ width: 120, height: 120, lineHeight: 0, flexShrink: 0, borderRadius: '50%', bgcolor: 'background.neutral' }}>{icon}</Box>
    </Card>
  );
}

// ----------------------------------------------------------------------

type IncomeProps = { title: string; total: number; percent: number | null; compare: string; categories: string[]; data: number[] };

/** BookingTotalIncomes */
export function IncomeWidget({ title, total, percent, compare, categories, data }: IncomeProps) {
  const theme = useTheme();
  const options = useChart({
    chart: { sparkline: { enabled: true } },
    colors: [hexAlpha(theme.palette.primary.lighter, 0.64)],
    stroke: { width: 3 },
    grid: { padding: { top: 6, left: 6, right: 6, bottom: 6 } },
    xaxis: { categories },
    tooltip: { y: { formatter: (value: number) => fCurrency(value), title: { formatter: () => '' } } },
    markers: { strokeColors: theme.vars.palette.primary.darker },
  });

  return (
    <Card sx={{ p: 3, borderRadius: 2, boxShadow: 'none', color: 'primary.lighter', bgcolor: 'primary.darker' }}>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <Box sx={{ mb: 1, typography: 'subtitle2' }}>{title}</Box>
          <Box sx={{ typography: 'h3' }}>{fCurrency(total)}</Box>
        </div>
        {percent !== null && (
          <Box sx={{ gap: 0.5, display: 'flex', alignItems: 'flex-end', flexDirection: 'column' }}>
            <Box sx={{ gap: 0.5, display: 'flex', alignItems: 'center', typography: 'subtitle2' }}>
              <Iconify icon={percent >= 0 ? 'eva:trending-up-fill' : 'eva:trending-down-fill'} />
              {percent > 0 && '+'}{fPercent(percent)}
            </Box>
            <Box component="span" sx={{ opacity: 0.64, typography: 'body2' }}>{compare}</Box>
          </Box>
        )}
      </Box>
      <Chart type="line" series={[{ name: title, data }]} options={options} sx={{ height: 120 }} />
      <SvgColor src={`${CONFIG.assetsDir}/assets/background/shape-square.svg`} sx={{ top: 0, left: 0, width: 280, zIndex: -1, height: 280, opacity: 0.08, position: 'absolute', color: 'primary.lighter', transform: 'rotate(90deg)' }} />
    </Card>
  );
}

// ----------------------------------------------------------------------

type BarsProps = CardProps & { title: string; data: { label: string; amount: number; color: PaletteColorKey }[] };

/** BookingBooked */
export function ChargesWidget({ title, data, ...other }: BarsProps) {
  const total = data.reduce((sum, d) => sum + d.amount, 0);
  return (
    <Card {...other}>
      <CardHeader title={title} />
      <Box component="ul" sx={{ p: 3, m: 0, gap: 3, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
        {data.map(({ label, amount, color }) => (
          <li key={label}>
            <Box sx={{ mb: 1, display: 'flex', alignItems: 'center' }}>
              <Box component="span" sx={{ typography: 'overline', flexGrow: 1 }}>{label}</Box>
              <Box component="span" sx={{ typography: 'subtitle1' }}>{fCurrency(amount)}</Box>
            </Box>
            <LinearProgress
              color={color}
              variant="determinate"
              aria-label={label}
              value={total ? (amount / total) * 100 : 0}
              sx={(theme) => ({
                height: 8,
                bgcolor: varAlpha(theme.vars.palette.grey['500Channel'], 0.16),
                [`& .${linearProgressClasses.bar}`]: {
                  background: `linear-gradient(135deg, ${theme.vars.palette[color].light}, ${theme.vars.palette[color].main})`,
                },
              })}
            />
          </li>
        ))}
      </Box>
    </Card>
  );
}

// ----------------------------------------------------------------------

type RadialsProps = CardProps & { data: { label: string; value: string; percent: number; color: PaletteColorKey }[] };

/** BookingCheckInWidgets */
export function RadialsWidget({ data, ...other }: RadialsProps) {
  const theme = useTheme();
  const smUp = useMediaQuery(theme.breakpoints.up('sm'));
  return (
    <Card {...other}>
      <Stack
        divider={<Divider flexItem orientation={smUp ? 'vertical' : 'horizontal'} sx={{ borderStyle: 'dashed' }} />}
        sx={{ flexDirection: { xs: 'column', sm: 'row' } }}
      >
        {data.map((item) => (
          <Box key={item.label} sx={{ py: 5, gap: 3, width: 1, display: 'flex', px: { xs: 3, sm: 2 }, alignItems: 'center', justifyContent: { sm: 'center' } }}>
            <Radial percent={item.percent} color={item.color} />
            <div>
              <Box sx={{ mb: 0.5, typography: 'h5' }}>{item.value}</Box>
              <Box sx={{ typography: 'body2', color: 'text.secondary' }}>{item.label}</Box>
            </div>
          </Box>
        ))}
      </Stack>
    </Card>
  );
}

function Radial({ percent, color }: { percent: number; color: PaletteColorKey }) {
  const theme = useTheme();
  const { light, main } = theme.palette[color];
  const options = useChart({
    chart: { sparkline: { enabled: true } },
    stroke: { width: 0 },
    fill: { type: 'gradient', gradient: { colorStops: [{ offset: 0, color: light, opacity: 1 }, { offset: 100, color: main, opacity: 1 }] } },
    plotOptions: {
      radialBar: {
        dataLabels: {
          name: { show: false },
          value: { offsetY: 6, fontSize: theme.typography.subtitle2.fontSize as string, formatter: (v: number) => `${num(v)} %` },
        },
      },
    },
  });
  return <Chart type="radialBar" series={[Math.round(percent)]} options={options} sx={{ width: 80, height: 80, flexShrink: 0 }} />;
}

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
