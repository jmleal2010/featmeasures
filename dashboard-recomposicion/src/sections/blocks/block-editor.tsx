'use client';

import type { Block, GroupType } from 'src/types/plan';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { GROUPS } from 'src/lib/plan';
import { useDiet, useCurrentClient } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { useAvoidCheck } from '../foods/allergens';
import { FoodRow, MissingNote } from '../common/ui';
import { AccentShape, MacroLabels } from '../common/widgets';
import { newRow, toRows, rowsReady, addedFoods, toPortions, PortionEditor } from '../foods/portion-editor';

// ----------------------------------------------------------------------

const GROUP_ICONS = {
  P: 'solar:dumbbell-large-minimalistic-bold',
  V: 'solar:medical-kit-bold',
  H: 'solar:electric-refueling-bold',
  F: 'solar:heart-bold',
  G: 'solar:box-minimalistic-bold',
} as const;

type Editing =
  | { kind: 'group'; group: number }
  | { kind: 'option'; group: number; index: number | null }
  | { kind: 'dish'; index: number | null };

/** Grupos, opciones y platos de un bloque: vale para una plantilla y para el de un cliente */
export function BlockEditor({ block, onSave: save }: { block: Block; onSave: (block: Block) => void }) {
  const diet = useDiet();
  const [editing, setEditing] = useState<Editing | null>(null);
  const missing = (Object.keys(GROUPS) as GroupType[]).filter((type) => !block.groups.some((g) => g.type === type));
  const setOptions = (group: number, options: Block['groups'][number]['options']) =>
    save({ ...block, groups: block.groups.map((g, i) => (i === group ? { ...g, options } : g)) });

  return (
    <>
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        {block.groups.map((g, group) => (
          <Card key={g.type}>
            <CardHeader
              avatar={<Box sx={{ width: 40, height: 40, display: 'flex', borderRadius: 1.25, alignItems: 'center', justifyContent: 'center', color: 'common.white', bgcolor: GROUPS[g.type].color }}><Iconify icon={GROUP_ICONS[g.type]} width={24} /></Box>}
              title={GROUPS[g.type].label}
              subheader={g.type === 'V' ? 'La que quieras: brócoli, judías verdes, ensalada, calabacín…' : g.pick > 1 ? `Elige ${g.pick} opciones distintas` : 'Elige 1 opción'}
              action={
                <>
                  <IconButton aria-label={`Ajustar el grupo ${GROUPS[g.type].label}`} onClick={() => setEditing({ kind: 'group', group })}><Iconify icon="solar:settings-bold" /></IconButton>
                  <IconButton aria-label={`Añadir opción de ${GROUPS[g.type].label}`} onClick={() => setEditing({ kind: 'option', group, index: null })}><Iconify icon="mingcute:add-line" /></IconButton>
                </>
              }
            />
            <Stack component="ul" spacing={0.5} sx={{ p: 3, m: 0, listStyle: 'none' }}>
              {g.options.map((foods, index) => (
                <FoodRow key={index} foods={foods} onEdit={() => setEditing({ kind: 'option', group, index })} />
              ))}
              {!g.options.length && <Typography component="li" variant="body2" sx={{ color: 'text.secondary' }}>Añade la primera opción con el botón +.</Typography>}
            </Stack>
          </Card>
        ))}
      </Box>
      {!!missing.length && (
        <Box sx={{ mt: 3, gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="subtitle2" sx={{ mr: 1 }}>Añadir grupo</Typography>
          {missing.map((type) => (
            <Button key={type} size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => save({ ...block, groups: [...block.groups, { type, pick: 1, options: [] }] })}>{GROUPS[type].label}</Button>
          ))}
        </Box>
      )}
      <Box sx={{ mt: 5, mb: 3, display: 'flex', alignItems: 'center' }}>
        <Typography variant="h5" component="h2" sx={{ flexGrow: 1 }}>Platos de esta comida</Typography>
        <Button variant="soft" color="primary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing({ kind: 'dish', index: null })}>Nuevo plato</Button>
      </Box>
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(3, 1fr)' } }}>
        {block.dishes.map((dish, index) => (
          <Card key={index} sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
              <Typography variant="subtitle1" sx={{ flexGrow: 1 }}>{dish.name}</Typography>
              <IconButton size="small" aria-label={`Editar ${dish.name}`} onClick={() => setEditing({ kind: 'dish', index })} sx={{ zIndex: 1 }}><Iconify icon="solar:pen-bold" /></IconButton>
            </Box>
            <Box sx={{ mt: 1 }}><MacroLabels macros={diet.portionMacros(dish.items)} /></Box>
            <Stack component="ul" spacing={0.75} sx={{ p: 0, m: 0, mt: 1.5, listStyle: 'none' }}>
              {dish.items.map((item) => <FoodRow key={item[0]} foods={[item]} />)}
            </Stack>
            {(dish.tip || dish.minutes) && <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 2, p: 1.5, borderRadius: 1, color: 'text.secondary', bgcolor: 'background.neutral' }}>{dish.minutes && <strong>{dish.minutes} min. </strong>}{dish.tip}</Typography>}
            <AccentShape color="primary" />
          </Card>
        ))}
        {!block.dishes.length && <Typography variant="body2" sx={{ color: 'text.secondary' }}>Un plato es una combinación ya hecha, lista para ponerla en el menú. Puedes dejarlo sin platos.</Typography>}
      </Box>

      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        {editing?.kind === 'group' && (
          <GroupForm
            group={block.groups[editing.group]}
            onClose={() => setEditing(null)}
            onSave={(pick) => save({ ...block, groups: block.groups.map((g, k) => (k === editing.group ? { ...g, pick } : g)) })}
            onDelete={() => save({ ...block, groups: block.groups.filter((_, k) => k !== editing.group) })}
          />
        )}
        {editing?.kind === 'option' && (
          <FoodsForm
            title={`Opción de ${GROUPS[block.groups[editing.group].type].label.toLowerCase()}`}
            foods={editing.index === null ? [] : block.groups[editing.group].options[editing.index]}
            onClose={() => setEditing(null)}
            onSave={({ items }) => {
              const { options } = block.groups[editing.group];
              setOptions(editing.group, editing.index === null ? [...options, items] : options.map((o, i) => (i === editing.index ? items : o)));
            }}
            onDelete={
              editing.index !== null && block.groups[editing.group].options.length > 1
                ? () => setOptions(editing.group, block.groups[editing.group].options.filter((_, i) => i !== editing.index))
                : undefined
            }
          />
        )}
        {editing?.kind === 'dish' && (
          <FoodsForm
            dish
            title={editing.index === null ? 'Nuevo plato' : 'Editar plato'}
            name={editing.index === null ? '' : block.dishes[editing.index].name}
            tip={editing.index === null ? '' : block.dishes[editing.index].tip}
            minutes={editing.index === null ? undefined : block.dishes[editing.index].minutes}
            foods={editing.index === null ? [] : block.dishes[editing.index].items}
            onClose={() => setEditing(null)}
            onSave={(dish) => save({ ...block, dishes: editing.index === null ? [...block.dishes, dish] : block.dishes.map((d, i) => (i === editing.index ? dish : d)) })}
            onDelete={editing.index === null ? undefined : () => save({ ...block, dishes: block.dishes.filter((_, i) => i !== editing.index) })}
          />
        )}
      </Dialog>
    </>
  );
}

// ----------------------------------------------------------------------

const MAX_PICK = 3;

type GroupFormProps = { group: Block['groups'][number]; onSave: (pick: number) => void; onDelete: () => void; onClose: () => void };

function GroupForm({ group, onSave, onDelete, onClose }: GroupFormProps) {
  const [pick, setPick] = useState(group.pick);
  const { label } = GROUPS[group.type];
  return (
    <>
      <DialogTitle>Grupo {label.toLowerCase()}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, display: 'flex', flexDirection: 'column' }}>
          <TextField select label="Cuántas opciones se eligen" value={pick} onChange={(e) => setPick(Number(e.target.value))}>
            {Array.from({ length: MAX_PICK }, (_, i) => i + 1).map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
          </TextField>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button color="error" onClick={() => { onDelete(); onClose(); }}>Quitar grupo</Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={() => { onSave(pick); onClose(); }}>Guardar</Button>
      </DialogActions>
    </>
  );
}

type FoodsFormProps = {
  title: string;
  dish?: boolean;
  name?: string;
  tip?: string;
  minutes?: number;
  foods: Block['dishes'][number]['items'];
  onSave: (dish: Block['dishes'][number]) => void;
  onDelete?: () => void;
  onClose: () => void;
};

function FoodsForm({ title, dish, foods, onSave, onDelete, onClose, ...initial }: FoodsFormProps) {
  const [name, setName] = useState(initial.name ?? '');
  const [tip, setTip] = useState(initial.tip ?? '');
  const [minutes, setMinutes] = useState(String(initial.minutes ?? ''));
  const badMinutes = !!minutes && !(/^\d+$/.test(minutes) && Number(minutes) >= 1 && Number(minutes) <= 600);
  const [rows, setRows] = useState(foods.length ? toRows(foods) : [newRow()]);
  const { blocked, notice } = useAvoidCheck({ diet: useDiet(), avoid: useCurrentClient()?.avoid, foods: addedFoods(rows, foods.map(([key]) => key)) });
  const ready = !blocked && !badMinutes && rowsReady(rows) && (!dish || !!name.trim());
  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {notice}
          <MissingNote text={(dish && !name.trim() && 'ponle un nombre') || (!rowsReady(rows) && 'elige cada alimento, sin repetir, y pon sus gramos') || (badMinutes && 'pon los minutos sin decimales, de 1 a 600')} />
          {dish && <TextField label="Nombre" value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />}
          <PortionEditor rows={rows} onChange={setRows} />
          {dish && <TextField label="Minutos (opcional)" value={minutes} onChange={(e) => setMinutes(e.target.value.trim())} sx={{ maxWidth: 200 }} slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 3 } }} />}
          {dish && <TextField label="Receta (opcional)" placeholder={'1. Cuece el arroz…\n2. Saltea el pollo…'} multiline minRows={4} value={tip} onChange={(e) => setTip(e.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} />}
        </Box>
      </DialogContent>
      <DialogActions>
        {onDelete && (
          <Button color="error" onClick={() => { onDelete(); onClose(); toast.success('Borrado'); }}>Borrar</Button>
        )}
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!ready} onClick={() => { onSave({ name: name.trim(), tip: tip.trim(), items: toPortions(rows), ...(minutes && { minutes: Number(minutes) }) }); onClose(); toast.success('Guardado'); }}>Guardar</Button>
      </DialogActions>
    </>
  );
}
