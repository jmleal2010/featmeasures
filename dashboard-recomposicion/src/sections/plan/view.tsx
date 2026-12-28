'use client';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { sumMacros } from 'src/lib/nutrition';
import { useProgress } from 'src/store/progress-context';
import { fDate, toISO, addDays, parseISO, daysBetween } from 'src/lib/format';
import { PLAN, itemLabel, adaptMeals, mealMacros, BLOCK_NAMES, shoppingList } from 'src/lib/plan';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { MacroLabels } from '../common/widgets';
import { AdaptedNotice } from '../common/adapted-notice';
import { Page, FoodRow, GroupLegend } from '../common/ui';

// ----------------------------------------------------------------------

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function PlanView() {
  const { state, update, menuDelta } = useProgress();
  const elapsed = daysBetween(state.planStart, toISO(new Date()));
  const cycle = Math.max(0, Math.floor(elapsed / 35));
  const current = elapsed >= 0 ? elapsed % 35 : 0;
  const [week, setWeek] = useState(Math.floor(current / 7));
  const [day, setDay] = useState(current % 7);

  const days = PLAN.weeks[week].map((d) => ({
    rest: d.rest,
    meals: adaptMeals(d.meals, menuDelta),
  }));
  const selected = days[day];
  const date = addDays(state.planStart, cycle * 35 + week * 7 + day);

  const setStart = (value: string) => {
    if (!value || Number.isNaN(parseISO(value).getTime())) return;
    const monday = addDays(value, -((parseISO(value).getDay() + 6) % 7));
    update((p) => ({ ...p, planStart: monday }));
  };

  return (
    <Page
      title="Menú semanal"
      description="Cinco semanas que se repiten. Pesa arroz, pasta, avena y legumbre en seco; carne y pescado, en crudo."
      action={
        <DatePicker
          label="Semana de inicio"
          value={dayjs(state.planStart)}
          onChange={(value) => value?.isValid() && setStart(value.format('YYYY-MM-DD'))}
          slotProps={{ textField: { size: 'small', helperText: 'Se ajusta al lunes', sx: { width: 200 } } }}
        />
      }
    >
      <AdaptedNotice sx={{ mb: 3 }} />
      <Tabs value={week} onChange={(_, v) => setWeek(v)} variant="scrollable" aria-label="Semana" sx={{ mb: 2 }}>
        {PLAN.weeks.map((_, i) => <Tab key={i} label={`Semana ${i + 1}`} />)}
      </Tabs>
      <Tabs value={day} onChange={(_, v) => setDay(v)} variant="scrollable" aria-label="Día" sx={{ mb: 3 }}>
        {DAYS.map((d) => <Tab key={d} label={d} />)}
      </Tabs>

      <Box sx={{ gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' } }}>
        <Card>
          <CardHeader
            title={`${DAYS[day]}, ${fDate(date)}`}
            subheader={selected.rest ? 'Día de descanso' : `Día de entrenamiento: ${PLAN.routine[day].name}`}
          />
          <Box sx={{ px: 3, pt: 2 }}><MacroLabels macros={sumMacros(selected.meals.map(mealMacros))} /></Box>
          <Stack spacing={2} sx={{ p: 3 }}>
            {selected.meals.map((meal, i) => (
              <Box key={i} sx={{ p: 2.5, borderRadius: 1.5, bgcolor: 'background.neutral' }}>
                <Box sx={{ gap: 1, mb: 1, display: 'flex', alignItems: 'center' }}>
                  <Typography variant="subtitle1" sx={{ flexGrow: 1 }}>{BLOCK_NAMES[meal.block]}</Typography>
                  <Label startIcon={<Iconify icon="solar:clock-circle-bold" />}>{meal.time}</Label>
                </Box>
                <MacroLabels macros={mealMacros(meal)} />
                <Stack component="ul" spacing={0.75} sx={{ p: 0, m: 0, mt: 2, listStyle: 'none' }}>
                  {meal.items.map((item, j) => <FoodRow key={j} type={item.type} foods={item.foods} label={itemLabel(item)} />)}
                </Stack>
              </Box>
            ))}
            <GroupLegend />
          </Stack>
        </Card>
        <Card>
          <CardHeader title="Lista de la compra" subheader={`Semana ${week + 1} completa, en Mercadona`} />
          <Stack component="ul" spacing={1} sx={{ p: 3, m: 0, listStyle: 'none' }}>
            {shoppingList(days.map((d) => d.meals)).map((item) => (
              <Box component="li" key={item.key} sx={{ gap: 2, display: 'flex', typography: 'body2', justifyContent: 'space-between' }}>
                <span>{item.name}</span>
                <Box component="strong" sx={{ whiteSpace: 'nowrap' }}>{item.amount}</Box>
              </Box>
            ))}
          </Stack>
        </Card>
      </Box>
    </Page>
  );
}
