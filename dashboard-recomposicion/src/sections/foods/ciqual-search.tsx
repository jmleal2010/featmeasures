'use client';

import type { CiqualFood } from 'src/lib/ciqual';

import { useMemo, useState } from 'react';

import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';

import { CIQUAL, CIQUAL_URL, loadCiqual, searchCiqual } from 'src/lib/ciqual';

/** Elegir el alimento de CIQUAL del que se copian los micronutrientes */
export function CiqualSearch({ onPick }: { onPick: (food: CiqualFood) => void }) {
  const [text, setText] = useState('');
  const [foods, setFoods] = useState<CiqualFood[] | null>(null);
  const [failed, setFailed] = useState(false);
  const options = useMemo(() => (foods ? searchCiqual(foods, text) : []), [foods, text]);

  const load = () => {
    setFailed(false);
    loadCiqual().then(setFoods).catch(() => setFailed(true));
  };

  return (
    <Autocomplete
      fullWidth
      value={null}
      blurOnSelect
      inputValue={text}
      options={options}
      filterOptions={(x) => x}
      onOpen={load}
      loading={!foods && !failed}
      loadingText="Cargando la tabla…"
      noOptionsText={failed ? 'No he podido cargar la tabla. Vuelve a abrirla.' : text.trim() ? 'Sin resultados. Prueba con menos palabras o en inglés.' : 'Escribe un alimento'}
      getOptionLabel={(option) => option.name}
      getOptionKey={(option) => option.code}
      onInputChange={(_, value, reason) => reason !== 'reset' && setText(value)}
      onChange={(_, food) => {
        if (!food) return;
        setText('');
        onPick(food);
      }}
      // Enter elige un resultado: no debe enviar el formulario
      onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Buscar equivalente en CIQUAL"
          placeholder="Lentejas cocidas"
          helperText={<span>Busca en español; los nombres salen en inglés. Datos de <Link href={CIQUAL_URL} target="_blank" rel="noopener">{CIQUAL}</Link> (Anses), con licencia CC BY 4.0.</span>}
        />
      )}
    />
  );
}
