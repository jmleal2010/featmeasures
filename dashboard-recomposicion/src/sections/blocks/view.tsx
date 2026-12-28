'use client';

import type { Block } from 'src/types/plan';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { newId } from 'src/lib/coach';
import { PLAN, GROUPS } from 'src/lib/plan';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page, FoodRow } from '../common/ui';
import { AdaptedNotice } from '../common/adapted-notice';
import { AccentShape, MacroLabels } from '../common/widgets';
import { newRow, toRows, rowsReady, toPortions, PortionEditor } from '../foods/portion-editor';

// ----------------------------------------------------------------------

const GROUP_ICONS = {
  P: 'solar:dumbbell-large-minimalistic-bold',
  V: 'solar:medical-kit-bold',
  H: 'solar:electric-refueling-bold',
  F: 'solar:heart-bold',
  G: 'solar:box-minimalistic-bold',
} as const;

type Editing =
  | { kind: 'block' }
  | { kind: 'option'; group: number; index: number | null }
  | { kind: 'dish'; index: number | null };

/** Bloques y platos de un cliente. Al editar se guardan las cantidades que se ven. */
export function BlocksView() {
  const { client, diet, updateDiet, menuDelta } = useProgress();
  const [selected, setSelected] = useState(diet.blocks[0].id);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState(false);

  const source = diet.blocks.find((b) => b.id === selected) ?? diet.blocks[0];
  const block = diet.adaptBlock(source, menuDelta);
  const original = PLAN.blocks.find((b) => b.id === source.id);

  const save = (next: Block) =>
    updateDiet((d) => ({ ...d, blocks: diet.blocks.map((b) => (b.id === next.id ? next : b)) }));
  const setOptions = (group: number, options: Block['groups'][number]['options']) =>
    save({ ...block, groups: block.groups.map((g, i) => (i === group ? { ...g, options } : g)) });

  const duplicate = () => {
    const copy: Block = { ...block, id: newId(), base: source.base ?? source.id, name: `${block.name} (copia)` };
    updateDiet((d) => ({ ...d, blocks: [...diet.blocks, copy] }));
    setSelected(copy.id);
    toast.success('Bloque duplicado: ya puedes cambiarlo');
  };
  const inUse = diet.usesBlock(source.id);

  return (
    <Page
      title="Bloques y platos"
      description={`Cada bloque es una combinación: se eligen opciones de cada grupo. Lo que cambies aquí es solo para ${client.name} y se seguirá recalculando con cada medición.`}
      action={<Button variant="contained" startIcon={<Iconify icon="solar:copy-bold" />} onClick={duplicate}>Duplicar bloque</Button>}
    >
      <AdaptedNotice sx={{ mb: 3 }} />
      <Tabs value={source.id} onChange={(_, v) => setSelected(v)} variant="scrollable" aria-label="Bloque" sx={{ mb: 3 }}>
        {diet.blocks.map((b) => <Tab key={b.id} value={b.id} label={b.name} />)}
      </Tabs>
      <Box sx={{ gap: 1, mb: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        <Typography variant="h5" component="h2" sx={{ flexGrow: 1 }}>{block.when}</Typography>
        <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:pen-bold" />} onClick={() => setEditing({ kind: 'block' })}>Cambiar nombre</Button>
        {original && source !== original && (
          <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:restart-bold" />} onClick={() => setDeleting(true)}>Volver al original</Button>
        )}
        {!original && (
          <Button size="small" color="error" startIcon={<Iconify icon="solar:trash-bin-trash-bold" />} onClick={() => setDeleting(true)}>Borrar bloque</Button>
        )}
      </Box>
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        {block.groups.map((g, group) => (
          <Card key={g.type}>
            <CardHeader
              avatar={<Box sx={{ width: 40, height: 40, display: 'flex', borderRadius: 1.25, alignItems: 'center', justifyContent: 'center', color: 'common.white', bgcolor: GROUPS[g.type].color }}><Iconify icon={GROUP_ICONS[g.type]} width={24} /></Box>}
              title={GROUPS[g.type].label}
              subheader={g.type === 'V' ? 'La que quieras: brócoli, judías verdes, ensalada, calabacín…' : g.pick === 2 ? 'Elige 2 opciones distintas' : 'Elige 1 opción'}
              action={<IconButton aria-label={`Añadir opción de ${GROUPS[g.type].label}`} onClick={() => setEditing({ kind: 'option', group, index: null })}><Iconify icon="mingcute:add-line" /></IconButton>}
            />
            <Stack component="ul" spacing={0.5} sx={{ p: 3, m: 0, listStyle: 'none' }}>
              {g.options.map((foods, index) => (
                <FoodRow key={index} foods={foods} onEdit={() => setEditing({ kind: 'option', group, index })} />
              ))}
            </Stack>
          </Card>
        ))}
      </Box>
      <Box sx={{ mt: 5, mb: 3, display: 'flex', alignItems: 'center' }}>
        <Typography variant="h5" component="h2" sx={{ flexGrow: 1 }}>Platos con este bloque</Typography>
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
            {dish.tip && <Typography variant="body2" sx={{ mt: 2, p: 1.5, borderRadius: 1, color: 'text.secondary', bgcolor: 'background.neutral' }}>{dish.tip}</Typography>}
            <AccentShape color="primary" />
          </Card>
        ))}
      </Box>

      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        {editing?.kind === 'block' && <BlockForm block={block} onSave={save} onClose={() => setEditing(null)} />}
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
            foods={editing.index === null ? [] : block.dishes[editing.index].items}
            onClose={() => setEditing(null)}
            onSave={(dish) => save({ ...block, dishes: editing.index === null ? [...block.dishes, dish] : block.dishes.map((d, i) => (i === editing.index ? dish : d)) })}
            onDelete={editing.index === null ? undefined : () => save({ ...block, dishes: block.dishes.filter((_, i) => i !== editing.index) })}
          />
        )}
      </Dialog>
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={original ? 'Volver al original' : 'Borrar bloque'}
        content={
          original
            ? `Se perderán los cambios que has hecho en ${block.name} para ${client.name}.`
            : inUse
              ? `${block.name} está en el menú semanal. Cámbialo allí antes de borrarlo.`
              : `Se borrará ${block.name} con sus platos.`
        }
        action={
          <Button
            variant="contained"
            color="error"
            disabled={!original && inUse}
            onClick={() => {
              if (original) {
                // Si el original usa un alimento que se borró, vuelve con él
                const keys = [...original.groups.flatMap((g) => g.options.flat()), ...original.dishes.flatMap((d) => d.items)].map(([key]) => key);
                const missing = Object.fromEntries(keys.filter((key) => !diet.foods[key]).map((key) => [key, PLAN.foods[key]]));
                updateDiet((d) => ({ ...d, foods: { ...diet.foods, ...missing }, blocks: diet.blocks.map((b) => (b.id === original.id ? original : b)) }));
              } else updateDiet((d) => ({ ...d, blocks: diet.blocks.filter((b) => b.id !== source.id) }));
              setDeleting(false);
              toast.success(original ? 'Bloque restablecido' : 'Bloque borrado');
            }}
          >
            {original ? 'Restablecer' : 'Borrar'}
          </Button>
        }
      />
    </Page>
  );
}

// ----------------------------------------------------------------------

function BlockForm({ block, onSave, onClose }: { block: Block; onSave: (block: Block) => void; onClose: () => void }) {
  const [name, setName] = useState(block.name);
  const [when, setWhen] = useState(block.when);
  return (
    <>
      <DialogTitle>Editar bloque</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <TextField label="Nombre" value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 40 } }} />
          <TextField label="Cuándo se come" value={when} onChange={(e) => setWhen(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!name.trim() || !when.trim()} onClick={() => { onSave({ ...block, name: name.trim(), when: when.trim() }); onClose(); }}>Guardar</Button>
      </DialogActions>
    </>
  );
}

type FoodsFormProps = {
  title: string;
  dish?: boolean;
  name?: string;
  tip?: string;
  foods: Block['dishes'][number]['items'];
  onSave: (dish: Block['dishes'][number]) => void;
  onDelete?: () => void;
  onClose: () => void;
};

function FoodsForm({ title, dish, foods, onSave, onDelete, onClose, ...initial }: FoodsFormProps) {
  const [name, setName] = useState(initial.name ?? '');
  const [tip, setTip] = useState(initial.tip ?? '');
  const [rows, setRows] = useState(foods.length ? toRows(foods) : [newRow()]);
  const ready = rowsReady(rows) && (!dish || !!name.trim());
  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {dish && <TextField label="Nombre" value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />}
          <PortionEditor rows={rows} onChange={setRows} />
          {dish && <TextField label="Preparación (opcional)" multiline minRows={2} value={tip} onChange={(e) => setTip(e.target.value)} slotProps={{ htmlInput: { maxLength: 400 } }} />}
        </Box>
      </DialogContent>
      <DialogActions>
        {onDelete && (
          <Button color="error" onClick={() => { onDelete(); onClose(); toast.success('Borrado'); }}>Borrar</Button>
        )}
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!ready} onClick={() => { onSave({ name: name.trim(), tip: tip.trim(), items: toPortions(rows) }); onClose(); toast.success('Guardado'); }}>Guardar</Button>
      </DialogActions>
    </>
  );
}
