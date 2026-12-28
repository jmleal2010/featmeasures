'use client';

import type { Meal } from 'src/types/plan';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';

import { useProgress } from 'src/store/progress-context';

import { newRow, toRows, rowsReady, PortionEditor } from '../foods/portion-editor';

type Props = { open: boolean; meal?: Meal; onSave: (meal: Meal) => void; onDelete?: () => void; onClose: () => void };

/** Cambiar una comida de un día, o añadirla */
export function MealDialog({ open, onClose, ...other }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {open && <MealForm onClose={onClose} {...other} />}
    </Dialog>
  );
}

const isTime = (text: string) => /^\d{2}:\d{2}$/.test(text);

function MealForm({ meal, onSave, onDelete, onClose }: Omit<Props, 'open'>) {
  const { diet, menuDelta } = useProgress();
  const [blockId, setBlockId] = useState(meal?.block ?? diet.blocks[0].id);
  const [time, setTime] = useState(meal?.time ?? '17:00');
  const [dish, setDish] = useState('');
  const [rows, setRows] = useState(meal ? meal.items.flatMap((item, i) => item.foods.map(([key, grams]) => newRow(key, grams, i))) : [newRow()]);

  const block = diet.blocks.find((b) => b.id === blockId) ?? diet.blocks[0];

  const pickDish = (index: string) => {
    setDish(index);
    setRows(toRows(diet.adaptDish(block, block.dishes[Number(index)].items, menuDelta)));
  };

  const handleSave = () => {
    const items: (Meal['items'][number] & { from?: number })[] = [];
    rows.forEach((row) => {
      const source = row.item === undefined ? undefined : meal?.items[row.item];
      // Lo que ya iba junto (pollo con su aceite) sigue junto
      const same = source && source.foods.some(([key]) => key === row.key);
      const existing = same ? items.find((i) => i.from === row.item) : undefined;
      if (existing) existing.foods.push([row.key!, row.grams!]);
      else items.push({ type: same ? source.type : diet.groupOf(row.key!), foods: [[row.key!, row.grams!]], ...(same && { from: row.item, ...(source.label && { label: source.label }) }) });
    });
    onSave({ block: blockId, time, items: items.map(({ from, ...item }) => item) });
    onClose();
  };

  return (
    <>
      <DialogTitle>{meal ? 'Cambiar comida' : 'Añadir comida'}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField select label="Bloque" value={block.id} onChange={(e) => { setBlockId(e.target.value); setDish(''); }}>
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
          <PortionEditor rows={rows} onChange={setRows} />
        </Box>
      </DialogContent>
      <DialogActions>
        {onDelete && <Button color="error" onClick={() => { onDelete(); onClose(); }}>Quitar del día</Button>}
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!rowsReady(rows) || !time.trim()} onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </>
  );
}
