'use client';

import type { FoodPortion } from 'src/types/plan';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Autocomplete from '@mui/material/Autocomplete';

import { EGG_GRAMS } from 'src/lib/plan';
import { useDiet } from 'src/store/progress-context';

import { Iconify } from 'src/components/iconify';
import { NumberInput } from 'src/components/number-input';

import { GroupDot } from '../common/ui';
import { AllergyNote } from './allergens';
import { MacroLabels } from '../common/widgets';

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

type Props = { rows: Row[]; onChange: (rows: Row[]) => void };

/** Lista de alimentos con sus cantidades */
export function PortionEditor({ rows, onChange }: Props) {
  const diet = useDiet();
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
                <Box component="li" key={key} {...props} sx={{ gap: 1 }}><GroupDot type={diet.groupOf(option)} />{diet.foods[option].name}</Box>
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
      <AllergyNote foods={rows.flatMap((r) => r.key ?? [])} />
    </Box>
  );
}
