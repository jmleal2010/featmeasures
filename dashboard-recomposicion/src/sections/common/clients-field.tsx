'use client';

import type { TrackedClient } from 'src/types/coach';

import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';

type Props = { clients: TrackedClient[]; value: TrackedClient[]; onChange: (ids: string[]) => void };

/** Elegir uno o varios clientes, escribiendo su nombre o todos de una vez */
export function ClientsField({ clients, value, onChange }: Props) {
  return (
    <div>
      <Autocomplete
        multiple
        disableCloseOnSelect
        options={clients}
        value={value}
        getOptionLabel={(c) => c.name}
        getOptionKey={(c) => c.id}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        noOptionsText="Ningún cliente con ese nombre"
        onChange={(_, list) => onChange(list.map((c) => c.id))}
        renderInput={(params) => <TextField {...params} label="Clientes" placeholder={value.length ? '' : 'Uno o varios'} />}
      />
      {clients.length > 1 && value.length < clients.length && <Button size="small" color="inherit" onClick={() => onChange(clients.map((c) => c.id))} sx={{ mt: 0.5 }}>Elegir todos ({clients.length})</Button>}
    </div>
  );
}
