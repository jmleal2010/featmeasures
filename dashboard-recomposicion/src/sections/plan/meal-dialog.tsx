'use client';

import type { Meal } from 'src/types/plan';
import type { Macros } from 'src/types/progress';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';

import { mealItems } from 'src/lib/swap';
import { mealFoods } from 'src/lib/menus';
import { sumMacros } from 'src/lib/nutrition';
import { useDiet, useCurrentClient } from 'src/store/progress-context';

import { MissingNote } from '../common/ui';
import { useAvoidCheck } from '../foods/allergens';
import { MacroSummary } from '../common/macro-summary';
import { newRow, toRows, rowsReady, addedFoods, toPortions, PortionEditor } from '../foods/portion-editor';

/** `delta`: con qué cantidades entran los platos, frente al plan base */
type Props = { open: boolean; meal?: Meal; delta: Macros; /** Lo demás del día y su objetivo */ day: { meals: Meal[]; goal?: Macros }; onSave: (meal: Meal) => void; onDelete?: () => void; onClose: () => void };

/** Cambiar una comida de un día, o añadirla */
export function MealDialog({ open, onClose, ...other }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {open && <MealForm onClose={onClose} {...other} />}
    </Dialog>
  );
}

const isTime = (text: string) => /^\d{2}:\d{2}$/.test(text);

function MealForm({ meal, delta, day, onSave, onDelete, onClose }: Omit<Props, 'open'>) {
  const diet = useDiet();
  const avoid = useCurrentClient()?.avoid;
  const [blockId, setBlockId] = useState(meal?.block ?? diet.blocks[0].id);
  const [time, setTime] = useState(meal?.time ?? '17:00');
  const [dish, setDish] = useState('');
  const [rows, setRows] = useState(meal ? meal.items.flatMap((item, i) => item.foods.map(([key, grams]) => newRow(key, grams, i))) : [newRow()]);

  const block = diet.blocks.find((b) => b.id === blockId) ?? diet.blocks[0];

  const { blocked, notice } = useAvoidCheck({ diet, avoid, foods: addedFoods(rows, mealFoods(meal ? [meal] : [])) });

  const pickDish = (index: string) => {
    setDish(index);
    setRows(toRows(diet.adaptDish(block, block.dishes[Number(index)].items, delta)));
  };

  const handleSave = () => {
    const items = mealItems(rows.map((r) => ({ key: r.key!, grams: r.grams!, item: r.item })), meal?.items ?? [], diet.groupOf);
    onSave({ block: blockId, time, items });
    onClose();
  };

  return (
    <>
      <DialogTitle>{meal ? 'Cambiar comida' : 'Añadir comida'}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {notice}
          <MissingNote text={(!rowsReady(rows) && 'elige cada alimento, sin repetir, y pon sus gramos') || (!time.trim() && 'pon el momento')} />
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField select label="Tipo de comida" value={block.id} onChange={(e) => { setBlockId(e.target.value); setDish(''); }}>
              {diet.blocks.map((b) => <MenuItem key={b.id} value={b.id}>{`${b.name} · ${b.when}`}</MenuItem>)}
            </TextField>
            {isTime(time) ? (
              <TimePicker label="Hora" value={dayjs(`2000-01-01T${time}`)} onChange={(value) => value?.isValid() && setTime(value.format('HH:mm'))} />
            ) : (
              <TextField label="Momento" value={time} onChange={(e) => setTime(e.target.value)} slotProps={{ htmlInput: { maxLength: 20 } }} />
            )}
          </Box>
          <TextField select label="Usar un plato (opcional)" value={dish} disabled={!block.dishes.length} onChange={(e) => pickDish(e.target.value)}>
            {block.dishes.map((d, i) => <MenuItem key={i} value={String(i)}>{d.name}</MenuItem>)}
          </TextField>
          {/* Siempre a la vista mientras se cambian las cantidades */}
          <Box sx={{ py: 1.5, top: 0, zIndex: 2, position: 'sticky', bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Así queda el día</Typography>
            <MacroSummary macros={sumMacros([...day.meals.filter((m) => m !== meal).map(diet.mealMacros), diet.portionMacros(toPortions(rows))])} goal={day.goal} />
          </Box>
          <PortionEditor rows={rows} onChange={setRows} />
        </Box>
      </DialogContent>
      <DialogActions>
        {onDelete && <Button color="error" onClick={() => { onDelete(); onClose(); }}>Quitar del día</Button>}
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={blocked || !rowsReady(rows) || !time.trim()} onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </>
  );
}
