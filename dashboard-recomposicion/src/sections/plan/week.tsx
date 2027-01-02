'use client';

import type { adaptedWeek } from 'src/lib/plan';
import type { Meal, MealItem } from 'src/types/plan';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import CardHeader from '@mui/material/CardHeader';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

import { num } from 'src/lib/format';
import { capital } from 'src/lib/food';
import { WEEKDAYS } from 'src/lib/coach';
import { mealFoods } from 'src/lib/menus';
import { kcal, sumMacros } from 'src/lib/nutrition';
import { useDiet } from 'src/store/progress-context';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { MacroLabels } from '../common/widgets';
import { AvoidLabels } from '../foods/allergens';
import { FoodRow, GroupLegend } from '../common/ui';

// ----------------------------------------------------------------------

type Days = Pick<ReturnType<typeof adaptedWeek>[number], 'rest' | 'meals'>[];
type Props = { days: Days; title: string; /** Detrás de las kcal de media */ note: string; onDay: (day: number) => void; onMeal: (day: number, meal: number) => void };

/** Los siete días a la vista, sin cantidades: para verlas, el día o la comida. En el móvil, uno debajo de otro. */
export function WeekCard({ days, title, note, onDay, onMeal }: Props) {
  const diet = useDiet();
  const totals = days.map((d) => kcal(sumMacros(d.meals.map(diet.mealMacros))));
  const rows = Math.max(...days.map((d) => d.meals.length)) + 2; // el día y «Añadir»
  const names = (item: MealItem) => item.label ?? item.foods.map(([key]) => diet.foods[key].name).join(' y ');

  return (
    <Card>
      <CardHeader
        title={title}
        subheader={`Da ${num(totals.reduce((a, b) => a + b, 0) / 7)} kcal de media al día. ${note}`}
      />
      <Box sx={{ overflowX: 'auto' }}>
        {/* Cada comida va a la misma altura en todos los días */}
        <Box
          sx={{
            p: 3,
            gap: 1,
            display: 'grid',
            minWidth: { md: 980 },
            gridAutoFlow: { md: 'column' },
            gridTemplateRows: { md: `repeat(${rows}, auto)` },
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(7, minmax(0, 1fr))' },
          }}
        >
          {days.map((d, i) => [
            <ButtonBase key={i} onClick={() => onDay(i)} aria-label={`Ver ${WEEKDAYS[i].toLowerCase()}`} sx={{ p: 1, mt: { xs: i ? 2 : 0, md: 0 }, borderRadius: 1, display: 'block', alignSelf: 'start', textAlign: 'left' }}>
              <Typography variant="subtitle2" component="span" sx={{ display: 'block' }}>{WEEKDAYS[i]}</Typography>
              <Typography variant="caption" component="span" sx={{ display: 'block', color: 'text.secondary' }}>{num(totals[i])} kcal · {d.rest ? 'descanso' : 'entreno'}</Typography>
            </ButtonBase>,
            ...d.meals.map((meal, j) => (
              <ButtonBase
                key={`${i}-${j}`}
                onClick={() => onMeal(i, j)}
                aria-label={`Cambiar ${diet.blockName(meal.block)}, ${WEEKDAYS[i].toLowerCase()}, ${meal.time}`}
                sx={{ p: 1, gap: 0.5, display: 'flex', borderRadius: 1, textAlign: 'left', alignItems: 'flex-start', flexDirection: 'column', justifyContent: 'flex-start', bgcolor: 'background.neutral', '&:hover': { bgcolor: 'action.hover' } }}
              >
                <Typography variant="caption" component="span" sx={{ color: 'text.secondary' }}>{meal.time}</Typography>
                <Typography variant="body2" component="span" sx={{ width: 1, overflowWrap: 'break-word', hyphens: 'auto' }}>{capital(meal.items.map(names).join(', '))}</Typography>
                <AvoidLabels foods={mealFoods([meal])} unchecked={false} />
              </ButtonBase>
            )),
            <Button key={`${i}-add`} size="small" color="primary" aria-label={`Añadir comida el ${WEEKDAYS[i].toLowerCase()}`} startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => onMeal(i, -1)} sx={{ alignSelf: 'start', gridRow: { md: rows } }}>Añadir</Button>,
          ])}
        </Box>
      </Box>
    </Card>
  );
}

type DayProps = { title: string; subheader: string; meals: Meal[]; onMeal: (meal: number) => void; onCopy: () => void; onReset?: () => void };

/** Un día con sus cantidades. `onMeal(-1)` añade una comida. */
export function DayCard({ title, subheader, meals, onMeal, onCopy, onReset }: DayProps) {
  const diet = useDiet();
  return (
    <Card>
      <CardHeader title={title} subheader={subheader} />
      <Box sx={{ px: 3, pt: 2, gap: 1, display: 'flex', flexWrap: 'wrap' }}>
        <Button size="small" variant="soft" color="primary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => onMeal(-1)}>Añadir comida</Button>
        <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:copy-bold" />} onClick={onCopy}>Copiar a otros días</Button>
        {onReset && <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:restart-bold" />} onClick={onReset}>Volver al original</Button>}
      </Box>
      <Box sx={{ px: 3, pt: 2 }}><MacroLabels macros={sumMacros(meals.map(diet.mealMacros))} /></Box>
      <Stack spacing={2} sx={{ p: 3 }}>
        {meals.map((meal, i) => (
          <Box key={i} sx={{ p: 2.5, borderRadius: 1.5, bgcolor: 'background.neutral' }}>
            <Box sx={{ gap: 1, mb: 1, display: 'flex', alignItems: 'center' }}>
              <Typography variant="subtitle1" sx={{ flexGrow: 1 }}>{diet.blockName(meal.block)}</Typography>
              <Label startIcon={<Iconify icon="solar:clock-circle-bold" />}>{meal.time}</Label>
              <IconButton size="small" aria-label={`Cambiar ${diet.blockName(meal.block)}, ${meal.time}`} onClick={() => onMeal(i)}><Iconify icon="solar:pen-bold" /></IconButton>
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
  );
}

export function ShoppingCard({ title, days, wide }: { title: string; days: Days; wide?: boolean }) {
  const diet = useDiet();
  return (
    <Card>
      <CardHeader title="Lista de la compra" subheader={title} />
      <Box component="ul" sx={{ p: 3, m: 0, listStyle: 'none', columnGap: 5, ...(wide && { columnCount: { sm: 2, lg: 3 } }) }}>
        {diet.shoppingList(days.map((d) => d.meals)).map((item) => (
          <Box component="li" key={item.key} sx={{ pb: 1, gap: 2, display: 'flex', breakInside: 'avoid', typography: 'body2', justifyContent: 'space-between' }}>
            <span>{item.name}</span>
            <Box component="strong" sx={{ whiteSpace: 'nowrap' }}>{item.amount}</Box>
          </Box>
        ))}
      </Box>
    </Card>
  );
}
