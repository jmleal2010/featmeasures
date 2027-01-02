'use client';

import type { FoodPortion } from 'src/types/plan';

import Box from '@mui/material/Box';
import List from '@mui/material/List';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import ListItemButton from '@mui/material/ListItemButton';

import { signed } from 'src/lib/format';
import { swapsFor } from 'src/lib/swap';
import { kcal } from 'src/lib/nutrition';
import { isClear, conflictOf } from 'src/lib/food';
import { useDiet, useCurrentClient } from 'src/store/progress-context';

import { AvoidLabels } from './allergens';

type Props = { portion: FoodPortion | null; taken: string[]; onPick: (key: string, grams: number) => void; onClose: () => void };

const MATCHED = { P: 'la misma proteína', H: 'los mismos carbohidratos', F: 'los mismos carbohidratos', G: 'la misma grasa', V: 'el mismo peso' };

/** Cambiar un alimento por otro de su grupo, con la cantidad ya calculada */
export function SwapDialog({ portion, onClose, ...other }: Props) {
  return (
    <Dialog open={!!portion} onClose={onClose} fullWidth maxWidth="xs">
      {portion && <SwapList portion={portion} onClose={onClose} {...other} />}
    </Dialog>
  );
}

function SwapList({ portion, taken, onPick, onClose }: Props & { portion: FoodPortion }) {
  const diet = useDiet();
  const avoid = useCurrentClient()?.avoid;
  // Lo que no debería comer, al final
  const bad = (key: string) => {
    const conflict = conflictOf(key, diet.foods[key], avoid);
    return Number(!!conflict && isClear(conflict));
  };
  const swaps = swapsFor(diet, portion).filter((s) => !taken.includes(s.key)).sort((a, b) => bad(a.key) - bad(b.key));

  return (
    <>
      <DialogTitle sx={{ pb: 1 }}>Cambiar {diet.portionLabel(portion)}</DialogTitle>
      <DialogContent>
        {swaps.length ? (
          <>
            <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>Cantidades con {MATCHED[diet.groupOf(portion[0])]}. Debajo, lo que cambia el resto.</Typography>
            <List disablePadding component="div">
              {swaps.map(({ key, grams, diff }) => (
                <ListItemButton key={key} onClick={() => onPick(key, grams)} sx={{ px: 1, mx: -1, borderRadius: 1, display: 'block' }}>
                  <Box sx={{ gap: 0.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
                    <Typography variant="subtitle2" component="span" sx={{ mr: 0.5 }}>{diet.portionLabel([key, grams])}</Typography>
                    <AvoidLabels foods={[key]} />
                  </Box>
                  <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                    {signed(kcal(diff), 0)} kcal · {signed(diff.p, 0)} g proteína · {signed(diff.c, 0)} g carbos · {signed(diff.f, 0)} g grasas
                  </Typography>
                </ListItemButton>
              ))}
            </List>
          </>
        ) : (
          <Alert severity="info">No hay otro alimento de su grupo con una cantidad razonable. Puedes añadir más en Alimentos.</Alert>
        )}
      </DialogContent>
      <DialogActions><Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button></DialogActions>
    </>
  );
}
