'use client';

import type { AlertProps } from '@mui/material/Alert';
import type { Diet } from 'src/lib/plan';
import type { Client } from 'src/types/coach';
import type { Avoid, FoodAllergens } from 'src/types/plan';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Checkbox from '@mui/material/Checkbox';
import TextField from '@mui/material/TextField';
import AlertTitle from '@mui/material/AlertTitle';
import DialogTitle from '@mui/material/DialogTitle';
import Autocomplete from '@mui/material/Autocomplete';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import FormControlLabel from '@mui/material/FormControlLabel';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useCoach } from 'src/store/coach-context';
import { useDiet, useCurrentClient } from 'src/store/progress-context';
import { capital, isClear, ALLERGENS, conflictOf, allergensOf, conflictText, ALLERGEN_KEYS } from 'src/lib/food';

import { Label } from 'src/components/label';

// ----------------------------------------------------------------------

/** Nunca dice que un alimento no lleva alérgenos sin que alguien haya mirado la etiqueta */
export function AllergenLabels({ allergens: a }: { allergens: FoodAllergens }) {
  return (
    <Box sx={{ gap: 0.5, display: 'flex', flexWrap: 'wrap' }}>
      {a.contains.map((key) => <Label key={key} color="error">{ALLERGENS[key]}</Label>)}
      {a.traces.map((key) => <Label key={key} color="warning">Trazas: {ALLERGENS[key].toLowerCase()}</Label>)}
      {!a.checked && <Label>Sin comprobar</Label>}
      {a.checked && !a.contains.length && !a.traces.length && <Label color="success">Ninguno en la etiqueta</Label>}
    </Box>
  );
}

/** Lo que hay que mirar de un alimento para el cliente abierto. Sin nada que señalar no pone nada: nunca dice que sea seguro. */
export function AvoidLabels({ foods, unchecked = true }: { foods: string[]; unchecked?: boolean }) {
  const diet = useDiet();
  const avoid = useCurrentClient()?.avoid;
  const list = foods.flatMap((key) => conflictOf(key, diet.foods[key], avoid) ?? []);
  const contains = [...new Set(list.flatMap((c) => c.contains))];
  const traces = [...new Set(list.flatMap((c) => c.traces))].filter((a) => !contains.includes(a));
  return (
    <>
      {contains.map((a) => <Label key={a} color="error">Contiene {ALLERGENS[a].toLowerCase()}</Label>)}
      {traces.map((a) => <Label key={a} color="warning">Trazas: {ALLERGENS[a].toLowerCase()}</Label>)}
      {list.some((c) => c.listed) && <Label color="error">A evitar</Label>}
      {unchecked && list.some((c) => c.unchecked) && <Label>Sin comprobar</Label>}
    </>
  );
}

const nameList = (diet: Diet, keys: string[]) => keys.map((key) => diet.foods[key].name).join(', ');

/** Lo que choca con lo apuntado y las etiquetas sin comprobar, por separado */
export function sortConflicts(diet: Diet, foods: string[], avoid?: Avoid) {
  const all = [...new Set(foods)].flatMap((key) => {
    const conflict = diet.foods[key] && conflictOf(key, diet.foods[key], avoid);
    return conflict ? [{ key, name: diet.foods[key].name, conflict }] : [];
  });
  return { clear: all.filter((a) => isClear(a.conflict)), unchecked: all.filter((a) => a.conflict.unchecked).map((a) => a.key) };
}

/**
 * Antes de dar alimentos a un cliente: si alguno choca con lo que tiene apuntado, o falta mirar su etiqueta,
 * hay que confirmarlo. `notice` va arriba del diálogo y `blocked` apaga el botón de guardar.
 */
export function useAvoidCheck({ diet, avoid, foods }: { diet: Diet; avoid?: Avoid; foods: string[] }) {
  const { clear, unchecked } = sortConflicts(diet, foods, avoid);
  // Si luego se añade otro, hay que volver a confirmar
  const pending = JSON.stringify([clear, unchecked]);
  const [accepted, setAccepted] = useState('');
  if (!clear.length && !unchecked.length) return { blocked: false, notice: null };
  const notice = (
    <Alert severity={clear.length ? 'error' : 'warning'}>
      <AlertTitle>{clear.length ? 'Hay alimentos que no debería comer' : 'Hay etiquetas sin comprobar'}</AlertTitle>
      {clear.map((c) => <div key={c.key}><strong>{capital(c.name)}</strong>: {conflictText(c.conflict)}.</div>)}
      {!!unchecked.length && <div>Sin comprobar la etiqueta: {nameList(diet, unchecked)}. Pueden llevar algo de lo que es alérgico.</div>}
      <FormControlLabel
        label="Lo he revisado y quiero ponerlo igualmente"
        control={<Checkbox size="small" color="default" checked={accepted === pending} onChange={(e) => setAccepted(e.target.checked ? pending : '')} />}
        slotProps={{ typography: { variant: 'subtitle2' } }}
      />
    </Alert>
  );
  return { blocked: accepted !== pending, notice };
}

/** Lo que el cliente tiene puesto y no debería comer, con botones para ir a cambiarlo */
export function AvoidAlert({ places, sx }: { places: { label: string; foods: string[]; onClick: () => void }[] } & Pick<AlertProps, 'sx'>) {
  const client = useCurrentClient();
  const diet = useDiet();
  const { clear, unchecked } = sortConflicts(diet, places.flatMap((p) => p.foods), client?.avoid);
  if (!client || (!clear.length && !unchecked.length)) return null;
  return (
    <Alert severity={clear.length ? 'error' : 'warning'} sx={sx}>
      <AlertTitle>{clear.length ? 'Hay alimentos que no debería comer' : 'Hay etiquetas sin comprobar'}</AlertTitle>
      {clear.map((c) => (
        <Box key={c.key} sx={{ mb: 1 }}>
          <strong>{capital(c.name)}</strong>: {conflictText(c.conflict)}. Ver en{' '}
          {places.filter((p) => p.foods.includes(c.key)).map((p, i) => (
            <span key={p.label}>{i > 0 && ', '}<Link component="button" type="button" color="inherit" underline="always" variant="subtitle2" onClick={p.onClick} sx={{ verticalAlign: 'baseline' }}>{p.label}</Link></span>
          ))}
        </Box>
      ))}
      {!!unchecked.length && (
        <div>
          {unchecked.length === 1 ? 'Hay un alimento' : `Hay ${unchecked.length} alimentos`} sin comprobar la etiqueta, y {unchecked.length === 1 ? 'puede' : 'pueden'} llevar algo de lo que es alérgico. Márcalo al mirarla en{' '}
          <Link component={RouterLink} href={paths.client(client.id).foods} color="inherit" underline="always" variant="subtitle2">Alimentos</Link>.
        </div>
      )}
    </Alert>
  );
}

/** Apuntar las alergias y lo que no quiere comer. El cuestionario solo se enseña: no rellena nada. */
function AvoidForm({ client, onClose }: { client: Client; onClose: () => void }) {
  const diet = useDiet();
  const { updateClient } = useCoach();
  const [allergens, setAllergens] = useState(client.avoid?.allergens ?? []);
  const [foods, setFoods] = useState(client.avoid?.foods ?? []);
  const answer = client.intake?.answers.dislikes?.trim();
  const options = Object.entries(diet.foods)
    .map(([key, { name }]) => ({ key, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const handleSave = () => {
    updateClient(client.id, (c) => ({ ...c, avoid: allergens.length || foods.length ? { allergens, foods } : undefined }));
    onClose();
  };

  return (
    <>
      <DialogTitle>Alergias de {client.name}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {answer && <Alert severity="info">En su cuestionario puso: «{answer}»</Alert>}
          <Autocomplete
            multiple
            disableCloseOnSelect
            value={allergens}
            options={ALLERGEN_KEYS}
            onChange={(_, value) => setAllergens(value)}
            getOptionLabel={(key) => ALLERGENS[key]}
            renderInput={(params) => <TextField {...params} label="Alergias e intolerancias" />}
          />
          <Autocomplete
            multiple
            disableCloseOnSelect
            value={foods}
            options={options}
            onChange={(_, value) => setFoods(value)}
            getOptionLabel={(food) => food.name}
            getOptionKey={(food) => food.key}
            isOptionEqualToValue={(a, b) => a.key === b.key}
            renderInput={(params) => <TextField {...params} label="Otros alimentos a evitar" helperText="Por alergia o porque no le gustan. Marca cada variante: solo se reconoce ese alimento." />}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </>
  );
}

const joined = (list: string[]) => list.map((a) => a.toLowerCase()).join(', ');

/** Lo que el cliente dijo en su cuestionario, junto a los alérgenos de lo que se le va a dar */
export function AllergyNote({ foods, sx }: { foods: string[] } & Pick<AlertProps, 'sx'>) {
  const client = useCurrentClient();
  const diet = useDiet();
  const [editing, setEditing] = useState(false);
  if (!client) return null;
  const { avoid } = client;
  const answer = client.intake?.answers.dislikes?.trim();
  const rows = [...new Set(foods)].flatMap((key) => {
    const food = diet.foods[key];
    if (!food) return [];
    const { contains, traces, note, checked } = allergensOf(key, food);
    const parts = [
      contains.length && `contiene ${joined(contains.map((a) => ALLERGENS[a]))}`,
      traces.length && `puede tener trazas de ${joined(traces.map((a) => ALLERGENS[a]))}`,
      note,
    ].filter(Boolean);
    return [{ name: food.name, text: parts.join('; '), checked }];
  });
  const known = rows.filter((r) => r.text);
  const unchecked = rows.filter((r) => !r.checked);

  return (
    <Alert severity={answer || avoid ? 'warning' : 'info'} sx={sx}>
      <AlertTitle>{answer || avoid ? 'Alergias y alimentos que no le gustan' : 'No consta si tiene alergias'}</AlertTitle>
      {!!avoid?.allergens.length && <div><strong>Alergias e intolerancias</strong>: {joined(avoid.allergens.map((a) => ALLERGENS[a]))}.</div>}
      {!!avoid?.foods.length && <div><strong>Otros alimentos a evitar</strong>: {joined(avoid.foods.map((f) => f.name))}.</div>}
      {answer && <div>En su cuestionario puso: «{answer}»</div>}
      {!avoid && (answer ? 'Apúntalo para que te avise al elegir alimentos.' : 'No hay respuesta en su cuestionario inicial. Pregúntaselo antes de darle alimentos nuevos.')}
      <div><Button size="small" color="inherit" variant="outlined" onClick={() => setEditing(true)} sx={{ my: 1 }}>{avoid ? 'Cambiar alergias' : 'Apuntar alergias'}</Button></div>
      {known.map((r) => <Box key={r.name} sx={{ mt: 0.5 }}><strong>{capital(r.name)}</strong>: {r.text}.</Box>)}
      {!!unchecked.length && <Box sx={{ mt: 0.5 }}>Sin comprobar la etiqueta: {unchecked.map((r) => r.name).join(', ')}.</Box>}
      <Dialog open={editing} onClose={() => setEditing(false)} fullWidth maxWidth="xs">{editing && <AvoidForm client={client} onClose={() => setEditing(false)} />}</Dialog>
    </Alert>
  );
}
