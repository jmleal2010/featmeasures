'use client';

import type { Mode } from './dialogs';
import type { Meal, PlanDay, MenuTemplate } from 'src/types/plan';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Button from '@mui/material/Button';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { dayKey, NO_DELTA } from 'src/lib/plan';
import { useCoach } from 'src/store/coach-context';
import { WEEKDAYS, isTracked } from 'src/lib/coach';
import { DietProvider } from 'src/store/progress-context';
import { goalOn, goalsOf, putMenu, menuWeek, openMenu, mealFoods, filledDays, setMenuDays } from 'src/lib/menus';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page } from '../common/ui';
import { MealDialog } from '../plan/meal-dialog';
import { CopyDayDialog } from '../plan/copy-day-dialog';
import { copyMenu, MenuTemplateDialog } from './dialogs';
import { DayCard, WeekCard, ShoppingCard } from '../plan/week';

// ----------------------------------------------------------------------

/** Una plantilla de menú por dentro: se ve y se cambia como el menú de un cliente */
export function MenuTemplateView({ id }: { id: string }) {
  const { state } = useCoach();
  const menu = state.menus?.find((m) => m.id === id);
  const all = <Button variant="outlined" color="inherit" component={RouterLink} href={paths.dashboard.menus} startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}>Todas</Button>;
  if (!menu) return <Page title="Plantilla de menú" action={all}><EmptyContent filled title="Esta plantilla no existe" description="Puede que la hayas borrado." sx={{ py: 8 }} /></Page>;
  return <MenuEditor menu={menu} back={all} />;
}

function MenuEditor({ menu, back }: { menu: MenuTemplate; back: React.ReactNode }) {
  const { state, update } = useCoach();
  const [mode, setMode] = useState<Mode>(null);
  const [week, setWeek] = useState(0);
  const [day, setDay] = useState(0);
  const [view, setView] = useState<'week' | 'day'>('week');
  const [editing, setEditing] = useState<number | null>(null); // -1 es una comida nueva
  const [copying, setCopying] = useState(false);
  const [repeating, setRepeating] = useState(false);
  const diet = useMemo(() => openMenu(menu.diet, state), [menu.diet, state]);
  const days = menuWeek(diet, week);
  const hasMeals = filledDays(diet).length > 0;
  const selected = days[day];
  const goals = goalsOf(menu, diet);
  const goal = goals && goalOn(goals, selected.rest);
  const others = diet.weeks.flatMap((_, w) => (w === week ? [] : w));
  const from = `${WEEKDAYS[day].toLowerCase()}, semana ${week + 1}`;

  const saveDays = (next: Record<string, Pick<PlanDay, 'rest' | 'meals'>>) =>
    update((prev) => ({ ...prev, menus: putMenu(prev.menus, { ...menu, diet: setMenuDays(menu.diet, diet, next) }) }));
  const saveMeals = (meals: Meal[]) => {
    saveDays({ [dayKey(week, day)]: { ...selected, meals } });
    toast.success('Plantilla actualizada');
  };

  return (
    <Page
      title={menu.name}
      description={[menu.description, 'Pulsa una comida para cambiarla. Los clientes que ya usan esta plantilla conservan su copia.'].filter(Boolean).join(' · ')}
      action={
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
          {back}
          <Button variant="outlined" color="inherit" startIcon={<Iconify icon="solar:pen-bold" />} onClick={() => setMode({ kind: 'edit', menu })}>Nombre y objetivo</Button>
          <Button variant="outlined" color="inherit" startIcon={<Iconify icon="solar:copy-bold" />} onClick={() => setMode({ kind: 'edit', menu: copyMenu(menu) })}>Duplicar</Button>
          <Button variant="outlined" color="inherit" disabled={!hasMeals} startIcon={<Iconify icon="solar:restart-bold" />} onClick={() => setMode({ kind: 'scale', menu })}>Variante por kcal</Button>
          <Button variant="contained" disabled={!hasMeals || !state.clients.some(isTracked)} startIcon={<Iconify icon="solar:import-bold" />} onClick={() => setMode({ kind: 'apply', menu })}>Aplicar a un cliente</Button>
        </Box>
      }
    >
      <DietProvider value={diet}>
        <Box sx={{ gap: 2, mb: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
          <Tabs value={week} onChange={(_, v) => setWeek(v)} variant="scrollable" aria-label="Semana" sx={{ minWidth: 0, flexGrow: 1 }}>
            {diet.weeks.map((_, i) => <Tab key={i} label={`Semana ${i + 1}`} />)}
          </Tabs>
          <ToggleButtonGroup exclusive size="small" value={view} onChange={(_, v) => v && setView(v)} aria-label="Cómo verlo">
            <ToggleButton value="week" sx={{ px: 2 }}>Semana</ToggleButton>
            <ToggleButton value="day" sx={{ px: 2 }}>Día</ToggleButton>
          </ToggleButtonGroup>
        </Box>
        {view === 'week' ? (
          <WeekCard
            days={days}
            title={`Semana ${week + 1}`}
            subheader="Cada cliente recibe estas comidas con las cantidades de su objetivo."
            goals={goals}
            action={days.some((d) => d.meals.length) && <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:copy-bold" />} onClick={() => setRepeating(true)}>Repetir en las demás semanas</Button>}
            onDay={(d) => {
              setDay(d);
              setView('day');
            }}
            onMeal={(d, meal) => {
              setDay(d);
              setEditing(meal);
            }}
          />
        ) : (
          <>
            <Tabs value={day} onChange={(_, v) => setDay(v)} variant="scrollable" aria-label="Día" sx={{ mb: 3 }}>
              {WEEKDAYS.map((d) => <Tab key={d} label={d} />)}
            </Tabs>
            <Box sx={{ gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' } }}>
              <DayCard
                title={`${WEEKDAYS[day]}, semana ${week + 1}`}
                subheader={`${selected.rest ? 'Día de descanso' : 'Día de entreno'}. Cada cliente recibe las cantidades de su objetivo`}
                meals={selected.meals}
                goal={goal}
                rest={selected.rest}
                onRest={(rest) => saveDays({ [dayKey(week, day)]: { ...selected, rest } })}
                onMeal={setEditing}
                onCopy={() => setCopying(true)}
              />
              <ShoppingCard title={`Semana ${week + 1}, con las cantidades de la plantilla`} days={days} />
            </Box>
          </>
        )}
        <MealDialog
          open={editing !== null}
          delta={NO_DELTA}
          day={{ meals: selected.meals, goal }}
          meal={editing === null || editing < 0 ? undefined : selected.meals[editing]}
          onClose={() => setEditing(null)}
          onSave={(meal) => saveMeals(editing === -1 ? [...selected.meals, meal] : selected.meals.map((m, i) => (i === editing ? meal : m)))}
          onDelete={editing !== null && editing >= 0 ? () => saveMeals(selected.meals.filter((_, i) => i !== editing)) : undefined}
        />
        <CopyDayDialog
          open={copying}
          from={from}
          weeks={diet.weeks.length}
          foods={mealFoods(selected.meals)}
          onCopy={(weeks, weekdays) => {
            saveDays(Object.fromEntries(weeks.flatMap((w) => weekdays.map((d) => [dayKey(w, d), selected]))));
            toast.success('Día copiado');
          }}
          onClose={() => setCopying(false)}
        />
      </DietProvider>
      <ConfirmDialog
        open={repeating}
        onClose={() => setRepeating(false)}
        title={`Repetir la semana ${week + 1}`}
        content={`Las otras ${others.length} semanas quedarán igual que esta. Lo que tengan ahora se sustituye.`}
        action={
          <Button
            variant="contained"
            onClick={() => {
              saveDays(Object.fromEntries(others.flatMap((w) => days.map((d, i) => [dayKey(w, i), d]))));
              setRepeating(false);
              toast.success('Semana repetida');
            }}
          >
            Repetir
          </Button>
        }
      />
      <MenuTemplateDialog mode={mode} onMode={setMode} />
    </Page>
  );
}
