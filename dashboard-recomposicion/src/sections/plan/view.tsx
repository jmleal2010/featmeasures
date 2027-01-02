'use client';

import type { Meal, PlanDay } from 'src/types/plan';

import dayjs from 'dayjs';
import { useState } from 'react';
import dynamic from 'next/dynamic';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { mealFoods } from 'src/lib/menus';
import { sessionOn } from 'src/lib/routine';
import { sumMacros } from 'src/lib/nutrition';
import { useProgress } from 'src/store/progress-context';
import { PLAN, dayKey, adaptedWeek } from 'src/lib/plan';
import { fDate, toISO, addDays, parseISO, daysBetween } from 'src/lib/format';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { MealDialog } from './meal-dialog';
import { MacroLabels } from '../common/widgets';
import { WeekCard, ShoppingCard } from './week';
import { AvoidAlert } from '../foods/allergens';
import { CopyDayDialog } from './copy-day-dialog';
import { AdaptedNotice } from '../common/adapted-notice';
import { Page, FoodRow, GroupLegend } from '../common/ui';

// ----------------------------------------------------------------------

const MenusDialog = dynamic(() => import('./menus-dialog').then((m) => m.MenusDialog));

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function PlanView() {
  const { client, state, update, target, diet, updateDiet } = useProgress();
  const elapsed = daysBetween(state.planStart, toISO(new Date()));
  const cycle = Math.max(0, Math.floor(elapsed / 35));
  const current = elapsed >= 0 ? elapsed % 35 : 0;
  const [week, setWeek] = useState(Math.floor(current / 7));
  const [day, setDay] = useState(current % 7);
  const [view, setView] = useState<'week' | 'day'>('week');
  const openDay = (i: number) => {
    setDay(i);
    setView('day');
  };

  const days = adaptedWeek(state, target, diet, week);
  const selected = days[day];
  const session = sessionOn(state, day);
  const date = addDays(state.planStart, cycle * 35 + week * 7 + day);

  const [editing, setEditing] = useState<number | null>(null); // -1 es una comida nueva
  const [copying, setCopying] = useState(false);
  const [menus, setMenus] = useState(false);
  const custom = !!state.diet?.days?.[dayKey(week, day)];

  const toSave = (meals: Meal[]): PlanDay => ({ rest: selected.writtenAsRest, delta: selected.delta, meals });

  const saveDay = (meals: Meal[]) =>
    updateDiet((d) => ({ ...d, days: { ...d.days, [dayKey(week, day)]: toSave(meals) } }));

  const resetDay = () => {
    const rest = Object.fromEntries(Object.entries(state.diet?.days ?? {}).filter(([key]) => key !== dayKey(week, day)));
    // El menú original puede usar un alimento que ya se borró: vuelve con él
    const keys = PLAN.weeks[week][day].meals.flatMap((m) => m.items.flatMap((i) => i.foods.map(([key]) => key)));
    const missing = Object.fromEntries(keys.filter((key) => !diet.foods[key]).map((key) => [key, PLAN.foods[key]]));
    updateDiet((d) => ({ ...d, days: rest, ...(Object.keys(missing).length && { foods: { ...diet.foods, ...missing } }) }));
    toast.success('Día restablecido');
  };

  const copyDay = (weeks: number[], weekdays: number[]) => {
    // Se guarda igual en todos: cada día lo ajusta según se entrene o se descanse
    const copies: Record<string, PlanDay> = {};
    weeks.forEach((w) => weekdays.forEach((d) => { if (w !== week || d !== day) copies[dayKey(w, d)] = toSave(selected.meals); }));
    updateDiet((d) => ({ ...d, days: { ...d.days, [dayKey(week, day)]: toSave(selected.meals), ...copies } }));
    toast.success('Día copiado');
  };

  const setStart = (value: string) => {
    if (!value || Number.isNaN(parseISO(value).getTime())) return;
    const monday = addDays(value, -((parseISO(value).getDay() + 6) % 7));
    update((p) => ({ ...p, planStart: monday }));
  };

  return (
    <Page
      title="Menú semanal"
      description={`El menú de ${client.name}: cinco semanas que se repiten. Pulsa una comida para cambiarla. Arroz, pasta y avena se pesan en seco; carne y pescado, en crudo.`}
      action={
        <Box sx={{ gap: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <DatePicker
            label="Semana de inicio"
            value={dayjs(state.planStart)}
            onChange={(value) => value?.isValid() && setStart(value.format('YYYY-MM-DD'))}
            slotProps={{ textField: { size: 'small', helperText: 'Se ajusta al lunes', sx: { width: 200 } } }}
          />
          <Button variant="outlined" color="inherit" startIcon={<Iconify icon="solar:copy-bold" />} onClick={() => setMenus(true)}>Plantillas</Button>
          <Button variant="contained" component={RouterLink} href={`${paths.client(client.id).print}?semana=${week + 1}`} startIcon={<Iconify icon="solar:download-bold" />}>Descargar PDF</Button>
        </Box>
      }
    >
      <AdaptedNotice sx={{ mb: 3 }} />
      <AvoidAlert
        sx={{ mb: 3 }}
        places={[
          ...days.map((d, i) => ({ label: DAYS[i].toLowerCase(), foods: mealFoods(d.meals), onClick: () => openDay(i) })),
          ...diet.weeks.flatMap((_, w) => (w === week ? [] : { label: `semana ${w + 1}`, foods: adaptedWeek(state, target, diet, w).flatMap((d) => mealFoods(d.meals)), onClick: () => setWeek(w) })),
        ]}
      />
      <Box sx={{ gap: 2, mb: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        <Tabs value={week} onChange={(_, v) => setWeek(v)} variant="scrollable" aria-label="Semana" sx={{ minWidth: 0, flexGrow: 1 }}>
          {diet.weeks.map((_, i) => <Tab key={i} label={`Semana ${i + 1}`} />)}
        </Tabs>
        <ToggleButtonGroup exclusive size="small" value={view} onChange={(_, v) => v && setView(v)} aria-label="Cómo verlo">
          <ToggleButton value="week" sx={{ px: 2 }}>Semana</ToggleButton>
          <ToggleButton value="day" sx={{ px: 2 }}>Día</ToggleButton>
        </ToggleButtonGroup>
      </Box>
      {view === 'week' && (
        <Stack spacing={3}>
          <WeekCard
            days={days}
            start={addDays(state.planStart, cycle * 35 + week * 7)}
            onDay={openDay}
            onMeal={(d, meal) => {
              setDay(d);
              setEditing(meal);
            }}
          />
          <ShoppingCard wide title={`Semana ${week + 1} completa, en Mercadona`} days={days} />
        </Stack>
      )}
      {view === 'day' && (
      <>
      <Tabs value={day} onChange={(_, v) => setDay(v)} variant="scrollable" aria-label="Día" sx={{ mb: 3 }}>
        {DAYS.map((d) => <Tab key={d} label={d} />)}
      </Tabs>

      <Box sx={{ gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' } }}>
        <Card>
          <CardHeader
            title={`${DAYS[day]}, ${fDate(date)}`}
            subheader={selected.rest ? 'Día de descanso' : `Día de entrenamiento${session ? `: ${session.name}` : ''}`}
          />
          <Box sx={{ px: 3, pt: 2, gap: 1, display: 'flex', flexWrap: 'wrap' }}>
            <Button size="small" variant="soft" color="primary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing(-1)}>Añadir comida</Button>
            <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:copy-bold" />} onClick={() => setCopying(true)}>Copiar a otros días</Button>
            {custom && <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:restart-bold" />} onClick={resetDay}>Volver al original</Button>}
          </Box>
          <Box sx={{ px: 3, pt: 2 }}><MacroLabels macros={sumMacros(selected.meals.map(diet.mealMacros))} /></Box>
          <Stack spacing={2} sx={{ p: 3 }}>
            {selected.meals.map((meal, i) => (
              <Box key={i} sx={{ p: 2.5, borderRadius: 1.5, bgcolor: 'background.neutral' }}>
                <Box sx={{ gap: 1, mb: 1, display: 'flex', alignItems: 'center' }}>
                  <Typography variant="subtitle1" sx={{ flexGrow: 1 }}>{diet.blockName(meal.block)}</Typography>
                  <Label startIcon={<Iconify icon="solar:clock-circle-bold" />}>{meal.time}</Label>
                  <IconButton size="small" aria-label={`Cambiar ${diet.blockName(meal.block)}, ${meal.time}`} onClick={() => setEditing(i)}><Iconify icon="solar:pen-bold" /></IconButton>
                </Box>
                <MacroLabels macros={diet.mealMacros(meal)} />
                <Stack component="ul" spacing={0.75} sx={{ p: 0, m: 0, mt: 2, listStyle: 'none' }}>
                  {meal.items.map((item, j) => <FoodRow key={j} type={item.type} foods={item.foods} label={diet.itemLabel(item)} />)}
                </Stack>
              </Box>
            ))}
            <GroupLegend />
          </Stack>
        </Card>
        <ShoppingCard title={`Semana ${week + 1} completa, en Mercadona`} days={days} />
      </Box>
      </>
      )}

      <MealDialog
        open={editing !== null}
        meal={editing === null || editing < 0 ? undefined : selected.meals[editing]}
        onClose={() => setEditing(null)}
        onSave={(meal) => {
          saveDay(editing === -1 ? [...selected.meals, meal] : selected.meals.map((m, i) => (i === editing ? meal : m)));
          toast.success('Menú actualizado');
        }}
        onDelete={editing !== null && editing >= 0 && selected.meals.length > 1 ? () => saveDay(selected.meals.filter((_, i) => i !== editing)) : undefined}
      />
      <CopyDayDialog open={copying} from={`${DAYS[day].toLowerCase()}, semana ${week + 1}`} weeks={diet.weeks.length} foods={mealFoods(selected.meals)} onCopy={copyDay} onClose={() => setCopying(false)} />
      {menus && <MenusDialog open onClose={() => setMenus(false)} />}
    </Page>
  );
}
