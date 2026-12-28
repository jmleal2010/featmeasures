'use client';

import type { Food, GroupType } from 'src/types/plan';

import { z } from 'zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';

import { num } from 'src/lib/format';
import { newId } from 'src/lib/coach';
import { GROUPS } from 'src/lib/plan';
import { kcal } from 'src/lib/nutrition';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page, GroupDot } from '../common/ui';
import { DataTable } from '../common/data-table';

// ----------------------------------------------------------------------

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
const TYPES = Object.keys(GROUPS) as GroupType[];

/** Alimentos de un cliente: los cambios no afectan a los demás */
export function FoodsView() {
  const { client, diet, updateDiet } = useProgress();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [editing, setEditing] = useState<string | null>(null); // '' es uno nuevo
  const [deleting, setDeleting] = useState<string | null>(null);

  const list = Object.entries(diet.foods)
    .filter(([key, f]) => (group === 'all' || diet.groupOf(key) === group) && plain(f.name).includes(plain(query.trim())))
    .sort(([, a], [, b]) => a.name.localeCompare(b.name, 'es'));
  const inUse = deleting !== null && diet.usesFood(deleting);

  return (
    <Page
      title="Alimentos"
      description={`Los alimentos con los que se montan los bloques y el menú de ${client.name}. Los valores son por 100 g.`}
      action={<Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing('')}>Nuevo alimento</Button>}
    >
      <DataTable
        paginate
        rowsPerPage={25}
        minWidth={800}
        emptyText="Ningún alimento coincide"
        toolbar={
          <Box sx={{ p: 2.5, gap: 2, display: 'flex', flexDirection: { xs: 'column', sm: 'row' } }}>
            <TextField select label="Grupo" value={group} onChange={(e) => setGroup(e.target.value)} sx={{ minWidth: { sm: 200 } }}>
              <MenuItem value="all">Todos</MenuItem>
              {TYPES.map((t) => <MenuItem key={t} value={t}>{GROUPS[t].label}</MenuItem>)}
            </TextField>
            <TextField
              fullWidth
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar alimento"
              slotProps={{
                htmlInput: { 'aria-label': 'Buscar alimento' },
                input: { startAdornment: <InputAdornment position="start"><Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} /></InputAdornment> },
              }}
            />
          </Box>
        }
        headCells={[
          { id: 'name', label: 'Alimento' },
          { id: 'group', label: 'Grupo' },
          { id: 'kcal', label: 'Kcal', align: 'right' },
          { id: 'p', label: 'Proteína', align: 'right' },
          { id: 'c', label: 'Carbos', align: 'right' },
          { id: 'f', label: 'Grasas', align: 'right' },
          { id: 'actions' },
        ]}
        rows={list.map(([key, f]) => (
          <TableRow hover key={key} sx={{ '& td': { whiteSpace: 'nowrap' } }}>
            <TableCell>
              <Box sx={{ typography: 'subtitle2', '&::first-letter': { textTransform: 'uppercase' } }}>{f.name}</Box>
              <Box sx={{ typography: 'caption', color: 'text.secondary' }}>{f.source}</Box>
            </TableCell>
            <TableCell><Box sx={{ gap: 1, display: 'flex' }}><GroupDot type={diet.groupOf(key)} />{GROUPS[diet.groupOf(key)].label}</Box></TableCell>
            <TableCell align="right">{num(kcal(f))}</TableCell>
            <TableCell align="right">{num(f.p, 1)} g</TableCell>
            <TableCell align="right">{num(f.c, 1)} g</TableCell>
            <TableCell align="right">{num(f.f, 1)} g</TableCell>
            <TableCell align="right">
              <IconButton aria-label={`Editar ${f.name}`} onClick={() => setEditing(key)}><Iconify icon="solar:pen-bold" /></IconButton>
              <IconButton color="error" aria-label={`Borrar ${f.name}`} onClick={() => setDeleting(key)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
            </TableCell>
          </TableRow>
        ))}
      />

      <Dialog open={editing !== null} onClose={() => setEditing(null)} fullWidth maxWidth="xs">
        {editing !== null && <FoodForm foodKey={editing || undefined} onClose={() => setEditing(null)} />}
      </Dialog>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Borrar alimento"
        content={
          deleting && (inUse
            ? `«${diet.foods[deleting]?.name}» aparece en los bloques o en el menú. Cámbialo allí antes de borrarlo.`
            : `Se borrará «${diet.foods[deleting]?.name}» solo para ${client.name}.`)
        }
        action={
          <Button
            variant="contained"
            color="error"
            disabled={inUse}
            onClick={() => {
              const foods = Object.fromEntries(Object.entries(diet.foods).filter(([key]) => key !== deleting));
              updateDiet((d) => ({ ...d, foods }));
              setDeleting(null);
              toast.success('Alimento borrado');
            }}
          >
            Borrar
          </Button>
        }
      />
    </Page>
  );
}

// ----------------------------------------------------------------------

const grams = z.number({ error: 'Rellena este campo' }).min(0, 'Mínimo 0').max(100, 'Máximo 100');
const schema = z
  .object({ name: z.string().trim().min(1, 'Escribe el nombre').max(60, 'Máximo 60 caracteres'), group: z.enum(['P', 'V', 'H', 'F', 'G']), p: grams, c: grams, f: grams })
  .refine((v) => v.p + v.c + v.f <= 101, { path: ['p'], message: 'Suman más de 100 g' });
type Output = z.output<typeof schema>;
type Input = { [K in keyof Output]: Output[K] | null };

function FoodForm({ foodKey, onClose }: { foodKey?: string; onClose: () => void }) {
  const { diet, updateDiet } = useProgress();
  const food = foodKey ? diet.foods[foodKey] : undefined;
  const methods = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema) as any,
    defaultValues: { name: food?.name ?? '', group: foodKey ? diet.groupOf(foodKey) : 'P', p: food?.p ?? null, c: food?.c ?? null, f: food?.f ?? null },
  });
  const onSubmit = methods.handleSubmit((data) => {
    const changed = !food || food.p !== data.p || food.c !== data.c || food.f !== data.f;
    const item: Food = { ...data, source: changed ? 'Añadido a mano' : food.source };
    updateDiet((d) => ({ ...d, foods: { ...diet.foods, [foodKey ?? newId()]: item } }));
    toast.success('Alimento guardado');
    onClose();
  });
  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>{food ? 'Editar alimento' : 'Nuevo alimento'}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.Text name="name" label="Nombre" />
          <Field.Select name="group" label="Grupo">
            {TYPES.map((t) => <MenuItem key={t} value={t}>{GROUPS[t].label}</MenuItem>)}
          </Field.Select>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Valores por 100 g, los de la etiqueta.</Typography>
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
            {[['p', 'Proteína'], ['c', 'Carbos'], ['f', 'Grasas']].map(([name, label]) => (
              <div key={name}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>{label}</Typography>
                <Field.NumberInput name={name} label={label} captionText="g" min={0} max={100} step={0.5} />
              </div>
            ))}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained">Guardar</Button>
      </DialogActions>
    </Form>
  );
}
