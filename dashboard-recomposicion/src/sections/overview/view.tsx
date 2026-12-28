'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { sumMacros } from 'src/lib/nutrition';
import { PHASE_NAMES } from 'src/lib/projection';
import { DashboardContent } from 'src/layouts/dashboard';
import { useProgress } from 'src/store/progress-context';
import { num, fDate, toISO, addDays, parseISO, daysBetween } from 'src/lib/format';
import { PLAN, itemLabel, adaptMeals, mealMacros, BLOCK_NAMES } from 'src/lib/plan';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { BodyKpis } from '../progress/body-kpis';
import { WeightChart } from '../progress/weight-chart';
import { DecisionCard } from '../common/decision-card';
import { MeasurementDialog } from '../common/measurement-dialog';
import { Welcome, GoalRadial, MacroDonut, MacroLabels, RadialWidget } from '../common/widgets';

// ----------------------------------------------------------------------

export function OverviewView() {
  const { state, update, latest, menuDelta } = useProgress();
  const [open, setOpen] = useState(false);

  const today = toISO(new Date());
  const elapsed = daysBetween(state.planStart, today);
  const started = elapsed >= 0;
  const dayIndex = started ? elapsed % 35 : 0;
  const planDay = PLAN.weeks[Math.floor(dayIndex / 7)][dayIndex % 7];
  const meals = adaptMeals(planDay.meals, menuDelta);
  const dayMacros = sumMacros(meals.map(mealMacros));
  const done = state.doneMeals[today] ?? [];
  const routine = PLAN.routine[(parseISO(today).getDay() + 6) % 7];

  const nextCheck = addDays(latest.date, 15);
  const daysLeft = daysBetween(today, nextCheck);
  const { goalLeanMin, goalLeanMax } = state.profile;

  const toggleMeal = (index: number) =>
    update((prev) => {
      const current = prev.doneMeals[today] ?? [];
      const next = current.includes(index) ? current.filter((i) => i !== index) : [...current, index];
      return { ...prev, doneMeals: { ...prev.doneMeals, [today]: next } };
    });

  return (
    <DashboardContent maxWidth="xl">
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Welcome
            title={`Hola de nuevo 👋\nEstás en ${PHASE_NAMES[state.phase].toLowerCase()}`}
            description={`Hoy toca ${routine ? routine.name : 'descanso'}. Última medición: ${fDate(latest.date)}.`}
            action={
              <Button variant="contained" color="primary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setOpen(true)}>
                Nueva medición
              </Button>
            }
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={3} sx={{ height: 1 }}>
            <RadialWidget
              title={daysLeft > 0 ? `Próxima medición, faltan ${daysLeft} días` : daysLeft === 0 ? 'Hoy toca medirte' : `Medición con ${-daysLeft} días de retraso`}
              value={fDate(nextCheck)}
              label={`${Math.max(0, daysLeft)} d`}
              percent={Math.min(100, Math.max(0, ((15 - daysLeft) / 15) * 100))}
              icon="solar:calendar-date-bold"
            />
            <RadialWidget
              color="info"
              title={started ? `Comidas de hoy · ${num(dayMacros.p)} g de proteína` : `El menú empieza el ${fDate(state.planStart)}`}
              value={started ? `${done.length} de ${meals.length}` : '5 semanas'}
              label={started ? `${num((done.length / meals.length) * 100)} %` : '0 %'}
              percent={started ? (done.length / meals.length) * 100 : 0}
              icon="custom:fast-food-fill"
            />
          </Stack>
        </Grid>

        <Grid size={12}>
          <BodyKpis />
        </Grid>

        <Grid size={12}>
          <DecisionCard />
        </Grid>

        <Grid size={{ xs: 12, md: 7, lg: 8 }}>
          <WeightChart />
        </Grid>
        <Grid size={{ xs: 12, md: 5, lg: 4 }}>
          <GoalRadial
            lean={latest.lean ?? 0}
            goals={[goalLeanMin, goalLeanMax]}
            action={<Button component={RouterLink} href={paths.dashboard.goal} size="small">Ver fases</Button>}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 7, lg: 8 }}>
          <Card>
            <CardHeader
              title={started ? 'Comidas de hoy' : `Primer día del plan: ${fDate(state.planStart)}`}
              subheader={started ? `Semana ${Math.floor(dayIndex / 7) + 1} · ${planDay.rest ? 'Descanso' : 'Entrenamiento'}` : 'Así será el lunes'}
              action={<Button component={RouterLink} href={paths.dashboard.plan} size="small" color="inherit" endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} sx={{ ml: -0.5 }} />}>Ver menú</Button>}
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
                      slotProps={{ input: { id: `comida-${index}`, 'aria-label': `Marcar ${BLOCK_NAMES[meal.block]}, ${meal.time}` } }}
                      sx={{ mt: -0.75, ml: -0.75 }}
                    />
                  )}
                  <Stack spacing={1}>
                    <Typography variant="subtitle2">{meal.time} · {BLOCK_NAMES[meal.block]}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>{meal.items.map(itemLabel).join(' + ')}</Typography>
                    <MacroLabels macros={mealMacros(meal)} />
                  </Stack>
                </Box>
              ))}
            </Stack>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5, lg: 4 }}>
          <Stack spacing={3}>
            <MacroDonut title="Macros del día" subheader={planDay.rest ? 'Día de descanso' : 'Día de entrenamiento'} macros={dayMacros} />
            <Card>
              <CardHeader
                title="Entrenamiento de hoy"
                subheader={routine ? routine.name : 'Domingo: descanso'}
                action={<Button component={RouterLink} href={paths.dashboard.routine} size="small">Ver rutina</Button>}
              />
              <Stack component="ul" spacing={2} sx={{ p: 3, m: 0, listStyle: 'none' }}>
                {routine ? (
                  routine.exercises.map((e) => (
                    <Box component="li" key={e.name} sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                      <Box sx={{ width: 40, height: 40, flexShrink: 0, display: 'flex', borderRadius: 1.25, alignItems: 'center', color: 'primary.main', justifyContent: 'center', bgcolor: 'background.neutral' }}>
                        <Iconify icon="solar:dumbbell-large-minimalistic-bold" />
                      </Box>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="subtitle2">{e.name}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{e.muscle}</Typography>
                      </Box>
                      <Label color="info">{e.sets} × {e.reps}</Label>
                    </Box>
                  ))
                ) : (
                  <Typography component="li" variant="body2">Camina suave si te apetece y duerme bien.</Typography>
                )}
              </Stack>
            </Card>
          </Stack>
        </Grid>
      </Grid>
      <MeasurementDialog open={open} onClose={() => setOpen(false)} />
    </DashboardContent>
  );
}
