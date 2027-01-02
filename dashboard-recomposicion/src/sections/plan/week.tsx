'use client';

import type { MealItem } from 'src/types/plan';
import type { adaptedWeek } from 'src/lib/plan';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

import { capital } from 'src/lib/food';
import { WEEKDAYS } from 'src/lib/coach';
import { mealFoods } from 'src/lib/menus';
import { kcal, sumMacros } from 'src/lib/nutrition';
import { num, fDate, addDays } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';

import { Iconify } from 'src/components/iconify';

import { AvoidLabels } from '../foods/allergens';

// ----------------------------------------------------------------------

type Days = ReturnType<typeof adaptedWeek>;
type Props = { days: Days; start: string; onDay: (day: number) => void; onMeal: (day: number, meal: number) => void };

/** Los siete días a la vista, sin cantidades: para verlas, el día o la comida. En el móvil, uno debajo de otro. */
export function WeekCard({ days, start, onDay, onMeal }: Props) {
  const { diet, target } = useProgress();
  const totals = days.map((d) => kcal(sumMacros(d.meals.map(diet.mealMacros))));
  const rows = Math.max(...days.map((d) => d.meals.length)) + 2; // el día y «Añadir»
  const names = (item: MealItem) => item.label ?? item.foods.map(([key]) => diet.foods[key].name).join(' y ');

  return (
    <Card>
      <CardHeader
        title={`Del ${fDate(start)} al ${fDate(addDays(start, 6))}`}
        subheader={`Da ${num(totals.reduce((a, b) => a + b, 0) / 7)} kcal de media al día. Su objetivo son ${num(target.average)}.`}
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
            <ButtonBase key={i} onClick={() => onDay(i)} aria-label={`Ver ${WEEKDAYS[i].toLowerCase()}`} sx={{ p: 1, mt: { xs: i ? 2 : 0, md: 0 }, borderRadius: 1, display: 'block', textAlign: 'left' }}>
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

export function ShoppingCard({ title, days, wide }: { title: string; days: Days; wide?: boolean }) {
  const { diet } = useProgress();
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
