'use client';

// Widgets de la demo de Minimals (sections/overview), adaptados a los datos del panel.

import type { Macros } from 'src/types/progress';
import type { PaletteColorKey } from 'src/theme/core';
import type { IconifyName } from 'src/components/iconify';

import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Divider from '@mui/material/Divider';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { useTheme, alpha as hexAlpha } from '@mui/material/styles';

import { kcal } from 'src/lib/nutrition';
import { CONFIG } from 'src/global-config';
import { num, signed } from 'src/lib/format';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { SvgColor } from 'src/components/svg-color';
import { Chart, useChart, ChartLegends } from 'src/components/chart';

// ----------------------------------------------------------------------

type GlassIcon = 'weight' | 'muscle' | 'fat' | 'waist' | 'energy' | 'food';

type KpiCardProps = {
  title: string;
  value: string;
  detail: string;
  icon: GlassIcon;
  color?: PaletteColorKey;
  unit?: string;
  history?: { label: string; value: number }[];
};

/** AnalyticsWidgetSummary */
export function KpiCard({ title, value, detail, icon, unit = '', history = [], color = 'primary' }: KpiCardProps) {
  const theme = useTheme();
  const hasHistory = history.length > 1;
  const change = hasHistory ? history[history.length - 1].value - history[0].value : 0;

  const chartOptions = useChart({
    chart: { sparkline: { enabled: true } },
    colors: [theme.palette[color].dark],
    xaxis: { categories: history.map((h) => h.label) },
    grid: { padding: { top: 6, left: 6, right: 6, bottom: 6 } },
    tooltip: { y: { formatter: (v: number) => `${num(v, 1)} ${unit}`, title: { formatter: () => '' } } },
    markers: { strokeWidth: 0 },
  });

  return (
    <Card
      sx={{
        p: { xs: 2, sm: 3 },
        height: 1,
        boxShadow: 'none',
        position: 'relative',
        color: `${color}.darker`,
        backgroundColor: 'common.white',
        backgroundImage: `linear-gradient(135deg, ${varAlpha(theme.vars.palette[color].lighterChannel, 0.48)}, ${varAlpha(theme.vars.palette[color].lightChannel, 0.48)})`,
      }}
    >
      <Box component="img" alt="" src={`${CONFIG.assetsDir}/assets/icons/glass/ic-glass-${icon}.svg`} sx={{ mb: 3, width: 48, height: 48 }} />

      {hasHistory && (
        <Box sx={{ top: 16, right: 16, gap: 0.5, display: 'flex', position: 'absolute', alignItems: 'center' }}>
          {Math.abs(change) >= 0.05 && <Iconify icon={change < 0 ? 'eva:trending-down-fill' : 'eva:trending-up-fill'} />}
          <Box component="span" sx={{ typography: 'subtitle2' }}>{signed(change)}</Box>
        </Box>
      )}

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
        <Box sx={{ flexGrow: 1, minWidth: 112 }}>
          <Box sx={{ mb: 1, typography: 'subtitle2' }}>{title}</Box>
          <Box sx={{ typography: 'h4' }}>{value}</Box>
          <Box sx={{ mt: 0.5, opacity: 0.8, typography: 'caption' }}>{detail}</Box>
        </Box>
        {hasHistory && (
          <Chart type="line" series={[{ data: history.map((h) => h.value) }]} options={chartOptions} sx={{ width: 84, height: 56 }} />
        )}
      </Box>

      <SvgColor
        src={`${CONFIG.assetsDir}/assets/background/shape-square.svg`}
        sx={{ top: 0, left: -20, width: 240, zIndex: -1, height: 240, opacity: 0.24, position: 'absolute', color: `${color}.main` }}
      />
    </Card>
  );
}

// ----------------------------------------------------------------------

type AccentCardProps = { label: string; value: string; detail?: string; icon: IconifyName; color?: PaletteColorKey };

/** CourseWidgetSummary */
export function AccentCard({ label, value, detail, icon, color = 'primary' }: AccentCardProps) {
  return (
    <Card sx={{ py: 3, pl: 3, pr: 2.5, height: 1 }}>
      <Box sx={{ pr: 5, typography: 'h4' }}>{value}</Box>
      <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>{label}</Typography>
      {detail && <Typography variant="caption" sx={{ color: 'text.disabled' }}>{detail}</Typography>}
      <Iconify icon={icon} width={36} sx={{ top: 24, right: 20, position: 'absolute', color: `${color}.main` }} />
      <AccentShape color={color} />
    </Card>
  );
}

export function AccentShape({ color }: { color: PaletteColorKey }) {
  return (
    <Box
      sx={(theme) => ({
        top: -44,
        width: 160,
        zIndex: -1,
        height: 160,
        right: -104,
        opacity: 0.12,
        borderRadius: 3,
        position: 'absolute',
        transform: 'rotate(40deg)',
        background: `linear-gradient(to right, ${theme.vars.palette[color].main}, transparent)`,
      })}
    />
  );
}

// ----------------------------------------------------------------------

type WelcomeProps = { title: string; description: string; action?: React.ReactNode };

/** AppWelcome */
export function Welcome({ title, description, action }: WelcomeProps) {
  return (
    <Box
      sx={(theme) => ({
        ...theme.mixins.bgGradient({
          images: [
            `linear-gradient(to right, ${varAlpha(theme.vars.palette.grey['900Channel'], 0.88)} 0%, ${theme.vars.palette.grey[900]} 75%)`,
            `url(${CONFIG.assetsDir}/assets/background/background-5.webp)`,
          ],
        }),
        py: 5,
        pr: 3,
        gap: 5,
        height: 1,
        borderRadius: 2,
        display: 'flex',
        pl: { xs: 3, md: 5 },
        alignItems: 'center',
        color: 'common.white',
        textAlign: { xs: 'center', md: 'left' },
        flexDirection: { xs: 'column', md: 'row' },
        border: `solid 1px ${theme.vars.palette.grey[800]}`,
      })}
    >
      <Box sx={{ display: 'flex', flex: '1 1 auto', flexDirection: 'column', alignItems: { xs: 'center', md: 'flex-start' } }}>
        <Typography variant="h4" component="h1" sx={{ mb: 1, whiteSpace: 'pre-line' }}>{title}</Typography>
        <Typography variant="body2" sx={{ mb: 3, opacity: 0.64, maxWidth: 400 }}>{description}</Typography>
        {action}
      </Box>
      <Box
        component="img"
        alt=""
        src={`${CONFIG.assetsDir}/assets/illustrations/characters/character-happy-jump.webp`}
        sx={{ height: 220, flexShrink: 0, display: { xs: 'none', sm: 'block' } }}
      />
    </Box>
  );
}

// ----------------------------------------------------------------------

type RadialWidgetProps = { title: string; value: string; percent: number; icon: IconifyName; label: string; color?: 'primary' | 'info' };

/** AppWidget */
export function RadialWidget({ title, value, percent, icon, label, color = 'primary' }: RadialWidgetProps) {
  const theme = useTheme();
  const palette = theme.palette[color];

  const chartOptions = useChart({
    chart: { sparkline: { enabled: true } },
    stroke: { width: 0 },
    fill: {
      type: 'gradient',
      gradient: {
        colorStops: [
          { offset: 0, color: palette.light, opacity: 1 },
          { offset: 100, color: palette.main, opacity: 1 },
        ],
      },
    },
    plotOptions: {
      radialBar: {
        dataLabels: {
          name: { show: false },
          value: {
            offsetY: 6,
            color: theme.vars.palette.common.white,
            fontSize: theme.typography.subtitle2.fontSize as string,
            formatter: () => label,
          },
        },
      },
    },
  });

  return (
    <Box
      sx={{
        p: 3,
        gap: 3,
        flex: '1 1 auto',
        borderRadius: 2,
        display: 'flex',
        overflow: 'hidden',
        position: 'relative',
        alignItems: 'center',
        color: 'common.white',
        bgcolor: `${color}.dark`,
      }}
    >
      <Box sx={{ display: 'flex', position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
        {/* Redondeado: al actualizarse, ApexCharts pinta el valor sin pasar por el formato */}
        <Chart type="radialBar" series={[Math.round(percent)]} options={chartOptions} sx={{ zIndex: 1, width: 80, height: 80 }} />
        <SvgColor
          src={`${CONFIG.assetsDir}/assets/background/shape-circle-3.svg`}
          sx={{ width: 200, height: 200, opacity: 0.08, position: 'absolute', color: `${color}.light` }}
        />
      </Box>
      <div>
        <Box sx={{ typography: 'h4' }}>{value}</Box>
        <Box sx={{ typography: 'subtitle2', opacity: 0.8 }}>{title}</Box>
      </div>
      <Iconify icon={icon} sx={{ width: 120, right: -40, height: 120, opacity: 0.08, position: 'absolute' }} />
    </Box>
  );
}

// ----------------------------------------------------------------------

type GoalRadialProps = { lean: number; goals: number[]; action?: React.ReactNode };

/** EcommerceSaleByGender */
export function GoalRadial({ lean, goals, action }: GoalRadialProps) {
  const theme = useTheme();
  const chartColors = [
    [theme.palette.primary.light, theme.palette.primary.main],
    [hexAlpha(theme.palette.warning.light, 0.8), hexAlpha(theme.palette.warning.main, 0.8)],
  ];

  const chartOptions = useChart({
    chart: { sparkline: { enabled: true } },
    colors: chartColors.map((c) => c[1]),
    labels: goals.map((g) => `Hacia ${num(g)} kg`),
    stroke: { width: 0 },
    fill: {
      type: 'gradient',
      gradient: {
        colorStops: chartColors.map((c) => [
          { offset: 0, color: c[0], opacity: 1 },
          { offset: 100, color: c[1], opacity: 1 },
        ]) as any,
      },
    },
    grid: { padding: { top: -40, bottom: -40 } },
    plotOptions: {
      radialBar: {
        hollow: { margin: 10, size: '32%' },
        track: { margin: 10, background: varAlpha(theme.vars.palette.grey['500Channel'], 0.08) },
        dataLabels: {
          total: { label: 'Magra', formatter: () => `${num(lean, 1)}` },
          value: { offsetY: 2, fontSize: theme.typography.h5.fontSize as string, formatter: (v: number) => `${num(v)} %` },
          name: { offsetY: -10 },
        },
      },
    },
  });

  return (
    <Card sx={{ height: 1, display: 'flex', flexDirection: 'column' }}>
      <CardHeader title="Objetivo de masa magra" subheader={`${num(Math.max(0, goals[0] - lean), 1)} kg hasta ${num(goals[0])} kg`} action={action} />
      <Chart
        type="radialBar"
        series={goals.map((g) => Math.min(100, Math.round((lean / g) * 100)))}
        options={chartOptions}
        slotProps={{ loading: { p: 4 } }}
        sx={{ my: 'auto', mx: 'auto', width: 260, height: 260 }}
      />
      <Divider sx={{ borderStyle: 'dashed' }} />
      <ChartLegends labels={chartOptions?.labels} colors={chartColors.map((c) => c[1])} sx={{ p: 3, justifyContent: 'center' }} />
    </Card>
  );
}

// ----------------------------------------------------------------------

/** CourseProgress */
export function MacroDonut({ title, subheader, macros }: { title: string; subheader?: string; macros: Macros }) {
  const theme = useTheme();
  const colors = [theme.palette.primary.main, theme.palette.warning.main, theme.palette.info.main];
  const total = kcal(macros);

  const chartOptions = useChart({
    chart: { sparkline: { enabled: true } },
    colors,
    labels: ['Proteína', 'Carbos', 'Grasas'],
    stroke: { width: 0 },
    tooltip: { y: { formatter: (v: number) => `${num(v)} kcal`, title: { formatter: (name: string) => name } } },
    plotOptions: {
      pie: {
        donut: {
          size: '72%',
          labels: {
            value: { formatter: (v: number | string) => num(Number(v)) },
            total: { label: 'Kcal', formatter: () => num(total) },
          },
        },
      },
    },
  });

  return (
    <Card>
      <CardHeader title={title} subheader={subheader} />
      <Chart type="donut" series={[macros.p * 4, macros.c * 4, macros.f * 9]} options={chartOptions} sx={{ my: 4, mx: 'auto', width: 220, height: 220 }} />
      <Divider sx={{ borderStyle: 'dashed' }} />
      <ChartLegends
        labels={['Proteína', 'Carbos', 'Grasas']}
        colors={colors}
        values={[macros.p, macros.c, macros.f].map((v) => `${num(v)} g`)}
        sx={{ p: 3, justifyContent: 'space-around' }}
      />
    </Card>
  );
}

// ----------------------------------------------------------------------

export function MacroLabels({ macros }: { macros: Macros }) {
  return (
    <Box sx={{ gap: 0.75, display: 'flex', flexWrap: 'wrap' }}>
      <Label color="primary">{num(macros.p)} g proteína</Label>
      <Label color="warning">{num(macros.c)} g carbos</Label>
      <Label color="info">{num(macros.f)} g grasas</Label>
      <Label>{num(kcal(macros))} kcal</Label>
    </Box>
  );
}
