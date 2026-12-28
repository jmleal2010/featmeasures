'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { todayISO } from 'src/lib/coach';
import { sessionOn } from 'src/lib/routine';
import { sumMacros } from 'src/lib/nutrition';
import { dayDelta, trainsOn } from 'src/lib/plan';
import { useProgress } from 'src/store/progress-context';
import { fDate, parseISO, daysBetween } from 'src/lib/format';

import { Iconify } from 'src/components/iconify';

import { MacroLabels } from '../common/widgets';

/** Lo que le toca hoy al cliente: comidas y entrenamiento */
export function useToday() {
  const { state, diet, target } = useProgress();
  const today = todayISO();
  const elapsed = daysBetween(state.planStart, today);
  const started = elapsed >= 0;
  const dayIndex = started ? elapsed % 35 : 0;
  const week = Math.floor(dayIndex / 7);
  const planDay = diet.weeks[week][dayIndex % 7];
  const rest = !trainsOn(state, dayIndex % 7);
  const meals = diet.adaptMeals(planDay.meals, dayDelta(target, planDay.rest, rest), planDay.delta);
  const weekday = (parseISO(today).getDay() + 6) % 7;
  return {
    today,
    started,
    week,
    rest,
    meals,
    macros: sumMacros(meals.map(diet.mealMacros)),
    // Si se han quitado comidas del día, sus marcas ya no cuentan
    done: (state.doneMeals[today] ?? []).filter((i) => i < meals.length),
    trains: trainsOn(state, weekday),
    session: sessionOn(state, weekday),
  };
}

export function TodayMealsCard({ onNavigate }: { onNavigate?: () => void }) {
  const { client, state, update, diet } = useProgress();
  const { today, started, week, rest, meals, done } = useToday();

  const toggleMeal = (index: number) =>
    update((prev) => {
      const current = prev.doneMeals[today] ?? [];
      const next = current.includes(index) ? current.filter((i) => i !== index) : [...current, index];
      return { ...prev, doneMeals: { ...prev.doneMeals, [today]: next } };
    });

  return (
    <Card>
      <CardHeader
        title={started ? 'Comidas de hoy' : `Primer día del menú: ${fDate(state.planStart)}`}
        subheader={started ? `Semana ${week + 1} · ${rest ? 'Descanso' : 'Entrenamiento'}` : 'Así será el primer lunes'}
        action={<Button component={RouterLink} href={paths.client(client.id).plan} onClick={onNavigate} size="small" color="inherit" endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} sx={{ ml: -0.5 }} />}>Ver menú</Button>}
      />
      <Stack component="ul" spacing={2} sx={{ p: 3, m: 0, listStyle: 'none' }}>
        {meals.map((meal, index) => (
          <Box
            component="li"
            key={index}
            sx={{ p: 2, gap: 1, display: 'flex', borderRadius: 1.5, alignItems: 'flex-start', bgcolor: 'background.neutral', ...(done.includes(index) && { opacity: 0.56 }) }}
          >
            {started && (
              <Checkbox
                size="small"
                checked={done.includes(index)}
                onChange={() => toggleMeal(index)}
                slotProps={{ input: { 'aria-label': `Marcar ${diet.blockName(meal.block)}, ${meal.time}` } }}
                sx={{ mt: -0.75, ml: -0.75 }}
              />
            )}
            <Stack spacing={1}>
              <Typography variant="subtitle2">{meal.time} · {diet.blockName(meal.block)}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{meal.items.map(diet.itemLabel).join(' + ')}</Typography>
              <MacroLabels macros={diet.mealMacros(meal)} />
            </Stack>
          </Box>
        ))}
      </Stack>
    </Card>
  );
}
