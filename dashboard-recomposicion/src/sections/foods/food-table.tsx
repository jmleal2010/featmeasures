'use client';

import type { Diet } from 'src/lib/plan';

import { useState } from 'react';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { num } from 'src/lib/format';
import { GROUPS } from 'src/lib/plan';
import { CIQUAL } from 'src/lib/ciqual';
import { kcal } from 'src/lib/nutrition';
import { useCoach } from 'src/store/coach-context';
import { plain, storeOf, ALLERGENS, NUTRIENTS, allergensOf, nutrientsOf } from 'src/lib/food';

import { Iconify } from 'src/components/iconify';

import { GroupDot } from '../common/ui';
import { GROUP_KEYS } from './food-form';
import { AllergenLabels } from './allergens';
import { DataTable } from '../common/data-table';

type Props = { diet: Diet; onEdit: (key: string) => void; onDelete: (key: string) => void };

/** La misma tabla para los alimentos generales y los de un cliente */
export function FoodTable({ diet, onEdit, onDelete }: Props) {
  const { nutritionist } = useCoach().state;
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const search = plain(query.trim());

  const list = Object.entries(diet.foods)
    .map(([key, food]) => ({ key, food, type: diet.groupOf(key), micros: nutritionist ? nutrientsOf(key, food) : null, allergens: allergensOf(key, food) }))
    .filter(({ food, type, allergens }) => {
      const text = [food.name, storeOf(food), ...[...allergens.contains, ...allergens.traces].map((a) => ALLERGENS[a])].join(' ');
      return (group === 'all' || type === group) && plain(text).includes(search);
    })
    .sort((a, b) => a.food.name.localeCompare(b.food.name, 'es'));

  return (
    <DataTable
      paginate
      rowsPerPage={25}
      minWidth={1080}
      emptyText="Ningún alimento coincide"
      toolbar={
        <Box sx={{ p: 2.5, gap: 2, display: 'flex', flexDirection: { xs: 'column', sm: 'row' } }}>
          <TextField select label="Grupo" value={group} onChange={(e) => setGroup(e.target.value)} sx={{ minWidth: { sm: 200 } }}>
            <MenuItem value="all">Todos</MenuItem>
            {GROUP_KEYS.map((t) => <MenuItem key={t} value={t}>{GROUPS[t].label}</MenuItem>)}
          </TextField>
          <TextField
            fullWidth
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, supermercado o alérgeno"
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
        { id: 'fiber', label: 'Fibra', align: 'right' },
        { id: 'allergens', label: 'Alérgenos' },
        { id: 'actions' },
      ]}
      rows={list.map(({ key, food: f, type, micros, allergens }) => (
        <TableRow hover key={key} sx={{ '& td': { whiteSpace: 'nowrap' } }}>
          <TableCell>
            <Box sx={{ typography: 'subtitle2', '&::first-letter': { textTransform: 'uppercase' } }}>{f.name}</Box>
            <Box sx={{ typography: 'caption', color: 'text.secondary' }}>{[storeOf(f), f.source].filter(Boolean).join(' · ')}</Box>
            {micros && <Box sx={{ maxWidth: 280, whiteSpace: 'normal', typography: 'caption', color: 'text.disabled' }}>{micros.equivalent ? `${CIQUAL}: ${micros.equivalent.name}` : 'Sin equivalente en CIQUAL'}</Box>}
          </TableCell>
          <TableCell><Box sx={{ gap: 1, display: 'flex' }}><GroupDot type={type} />{GROUPS[type].label}</Box></TableCell>
          <TableCell align="right">{num(kcal(f))}</TableCell>
          <TableCell align="right">{num(f.p, 1)} g</TableCell>
          <TableCell align="right">{num(f.c, 1)} g</TableCell>
          <TableCell align="right">{num(f.f, 1)} g</TableCell>
          <TableCell align="right">{(micros?.extra ?? f.extra)?.fiber === undefined ? '—' : `${num((micros?.extra ?? f.extra)!.fiber!, 1)} ${NUTRIENTS.fiber.unit}`}</TableCell>
          <TableCell sx={{ minWidth: 200 }}><AllergenLabels allergens={allergens} /></TableCell>
          <TableCell align="right">
            <IconButton aria-label={`Editar ${f.name}`} onClick={() => onEdit(key)}><Iconify icon="solar:pen-bold" /></IconButton>
            <IconButton color="error" aria-label={`Borrar ${f.name}`} onClick={() => onDelete(key)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
          </TableCell>
        </TableRow>
      ))}
    />
  );
}
