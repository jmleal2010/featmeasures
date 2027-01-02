'use client';

import type { FoodPortion } from 'src/types/plan';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Autocomplete from '@mui/material/Autocomplete';

import { EGG_GRAMS } from 'src/lib/plan';
import { useDiet } from 'src/store/progress-context';

import { Iconify } from 'src/components/iconify';
import { NumberInput } from 'src/components/number-input';

import { GroupDot } from '../common/ui';
import { SwapDialog } from './swap-dialog';
import { MacroLabels } from '../common/widgets';
import { AllergyNote, AvoidLabels } from './allergens';

// ----------------------------------------------------------------------

/** `item`: a qué elemento de la comida pertenecía, para no separar combinaciones */
export type Row = { id: number; key: string | null; grams: number | null; item?: number };

let lastId = 0;
export const newRow = (key: string | null = null, grams: number | null = null, item?: number): Row => ({ id: ++lastId, key, grams, item });
export const toRows = (foods: FoodPortion[]) => foods.map(([key, grams]) => newRow(key, grams));
export const toPortions = (rows: Row[]) =>
  rows.flatMap((r): FoodPortion[] => (r.key && r.grams && r.grams > 0 ? [[r.key, r.grams]] : []));
export const rowsReady = (rows: Row[]) =>
  rows.length > 0 && rows.every((r) => r.key && r.grams && r.grams > 0 && r.grams <= 5000) && new Set(rows.map((r) => r.key)).size === rows.length;

/** Los que no estaban antes: son los que hay que comprobar al guardar */
export const addedFoods = (rows: Row[], before: string[]) => rows.flatMap((r) => (r.key && !before.includes(r.key) ? [r.key] : []));

type Props = { rows: Row[]; onChange: (rows: Row[]) => void };

/** Lista de alimentos con sus cantidades */
export function PortionEditor({ rows, onChange }: Props) {
  const diet = useDiet();
  const [swapping, setSwapping] = useState<Row | null>(null);
  const options = Object.keys(diet.foods).sort((a, b) => diet.foods[a].name.localeCompare(diet.foods[b].name, 'es'));
  const set = (id: number, change: Partial<Row>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...change } : r)));

  return (
    <Box sx={{ gap: 2, display: 'flex', flexDirection: 'column' }}>
      {rows.map((row) => {
        const egg = row.key === 'hue';
        const name = row.key ? diet.foods[row.key].name : 'alimento';
        return (
          <Box key={row.id} sx={{ gap: 1, display: 'flex', alignItems: 'center', flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
            <Autocomplete
              fullWidth
              disableClearable={!!row.key as true}
              value={row.key as string}
              options={options.filter((o) => o === row.key || !rows.some((r) => r.key === o))}
              getOptionLabel={(key) => diet.foods[key].name}
              onChange={(_, key) => set(row.id, { key, grams: key === 'hue' ? EGG_GRAMS * 2 : egg ? null : row.grams })}
              renderOption={({ key, ...props }, option) => (
                <Box component="li" key={key} {...props} sx={{ gap: 1, flexWrap: 'wrap' }}><GroupDot type={diet.groupOf(option)} />{diet.foods[option].name}<AvoidLabels foods={[option]} /></Box>
              )}
              renderInput={(params) => <TextField {...params} label="Alimento" />}
            />
            <Box sx={{ width: 152, flexShrink: 0 }}>
              <NumberInput
                label={`Cantidad de ${name}`}
                captionText={egg ? 'unidades' : 'gramos'}
                min={1}
                max={egg ? 20 : 5000}
                step={egg ? 1 : 5}
                value={egg && row.grams ? Math.round(row.grams / EGG_GRAMS) : row.grams}
                onChange={(_, value) => set(row.id, { grams: value === null ? null : egg ? Math.round(value) * EGG_GRAMS : value })}
              />
            </Box>
 <Tooltip title="Cambiar por otro equivalente">
              <span>
                <IconButton disabled={!row.key || !row.grams} aria-label={`Cambiar ${name} por otro equivalente`} onClick={() => setSwapping(row)} sx={{ color: 'text.primary' }}><Iconify icon="solar:transfer-horizontal-bold-duotone" /></IconButton>
              </span>
            </Tooltip>
            <IconButton color="error" aria-label={`Quitar ${name}`} onClick={() => onChange(rows.filter((r) => r.id !== row.id))}>
              <Iconify icon="solar:trash-bin-trash-bold" />
            </IconButton>
          </Box>
        );
      })}
      <Box sx={{ gap: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <Button size="small" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => onChange([...rows, newRow()])}>Añadir alimento</Button>
        <MacroLabels macros={diet.portionMacros(toPortions(rows))} />
      </Box>
      <SwapDialog
        portion={swapping?.key && swapping.grams ? [swapping.key, swapping.grams] : null}
        taken={rows.flatMap((r) => r.key ?? [])}
        onPick={(key, grams) => { if (swapping) set(swapping.id, { key, grams }); setSwapping(null); }}
        onClose={() => setSwapping(null)}
      />
      <AllergyNote foods={rows.flatMap((r) => r.key ?? [])} />
    </Box>
  );
}
