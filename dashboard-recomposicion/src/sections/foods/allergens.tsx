'use client';

import type { AlertProps } from '@mui/material/Alert';
import type { FoodAllergens } from 'src/types/plan';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';

import { capital, ALLERGENS, allergensOf } from 'src/lib/food';
import { useDiet, useCurrentClient } from 'src/store/progress-context';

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

const joined = (list: string[]) => list.map((a) => a.toLowerCase()).join(', ');

/** Lo que el cliente dijo en su cuestionario, junto a los alérgenos de lo que se le va a dar */
export function AllergyNote({ foods, sx }: { foods: string[] } & Pick<AlertProps, 'sx'>) {
  const client = useCurrentClient();
  const diet = useDiet();
  if (!client) return null;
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
    <Alert severity={answer ? 'warning' : 'info'} sx={sx}>
      <AlertTitle>{answer ? 'Alergias y alimentos que no le gustan' : 'No consta si tiene alergias'}</AlertTitle>
      {answer ? <>En su cuestionario puso: «{answer}»</> : 'No hay respuesta en su cuestionario inicial. Pregúntaselo antes de darle alimentos nuevos.'}
      {known.map((r) => <Box key={r.name} sx={{ mt: 0.5 }}><strong>{capital(r.name)}</strong>: {r.text}.</Box>)}
      {!!unchecked.length && <Box sx={{ mt: 0.5 }}>Sin comprobar la etiqueta: {unchecked.map((r) => r.name).join(', ')}.</Box>}
    </Alert>
  );
}
