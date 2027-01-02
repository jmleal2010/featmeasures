'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import DialogTitle from '@mui/material/DialogTitle';
import Autocomplete from '@mui/material/Autocomplete';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { addFoods } from 'src/lib/food';
import { createDiet } from 'src/lib/plan';
import { useCoach } from 'src/store/coach-context';
import { useProgress, DietProvider } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';

import { AllergyNote, AvoidLabels, useAvoidCheck } from './allergens';

/** Copiar alimentos generales a un cliente */
export function CopyFoodsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {open && <CopyForm onClose={onClose} />}
    </Dialog>
  );
}

function CopyForm({ onClose }: { onClose: () => void }) {
  const { state } = useCoach();
  const { client, diet, updateDiet } = useProgress();
  const [keys, setKeys] = useState<string[]>([]);
  const options = Object.keys(state.foods)
    .filter((key) => !diet.foods[key])
    .sort((a, b) => state.foods[a].name.localeCompare(state.foods[b].name, 'es'));

  const general = useMemo(() => createDiet({ foods: state.foods }), [state.foods]);
  const { blocked, notice } = useAvoidCheck({ diet: general, avoid: client.avoid, foods: keys });

  const handleCopy = () => {
    updateDiet((d) => ({ ...d, foods: addFoods(diet.foods, state.foods, keys) }));
    toast.success(keys.length === 1 ? 'Alimento añadido' : `${keys.length} alimentos añadidos`);
    onClose();
  };

  return (
    <>
      <DialogTitle>Traer de los generales</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {options.length ? (
            <DietProvider value={general}>
              {notice}
              <Autocomplete
                multiple
                disableCloseOnSelect
                value={keys}
                options={options}
                onChange={(_, value) => setKeys(value)}
                getOptionLabel={(key) => state.foods[key].name}
                renderOption={({ key: id, ...props }, key) => <Box component="li" key={id} {...props} sx={{ gap: 1, flexWrap: 'wrap' }}>{state.foods[key].name}<AvoidLabels foods={[key]} /></Box>}
                renderInput={(params) => <TextField {...params} label="Alimentos" helperText={`Son copias: lo que cambies después es solo para ${client.name}.`} />}
              />
              {!!keys.length && <AllergyNote foods={keys} />}
            </DietProvider>
          ) : (
            <Alert severity="info">{client.name} ya tiene todos los alimentos generales.</Alert>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!keys.length || blocked} onClick={handleCopy}>Añadir</Button>
      </DialogActions>
    </>
  );
}
