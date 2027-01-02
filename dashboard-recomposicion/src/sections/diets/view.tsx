'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { num } from 'src/lib/format';
import { plain } from 'src/lib/food';
import { mealFoods } from 'src/lib/menus';
import { isTracked } from 'src/lib/coach';
import { adaptedWeek } from 'src/lib/plan';
import { PHASE_NAMES } from 'src/lib/projection';
import { useCoach } from 'src/store/coach-context';
import { kcal, sumMacros } from 'src/lib/nutrition';
import { useProgress, ProgressProvider } from 'src/store/progress-context';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { Page } from '../common/ui';
import { DataTable } from '../common/data-table';
import { sortConflicts } from '../foods/allergens';
import { ClientName, clickableRow } from '../clients/parts';

// ----------------------------------------------------------------------

const MAX_GAP = 200; // kcal, como el aviso del menú

/** La dieta de cada cliente de un vistazo. Al pulsar una fila se abre. */
export function DietsView() {
  const { state } = useCoach();
  const [query, setQuery] = useState('');
  const clients = state.clients.filter(isTracked).filter((c) => plain(c.name).includes(plain(query.trim())));

  return (
    <Page
      title="Dietas"
      description="Lo que come cada cliente. Pulsa uno para ver su semana y cambiarla."
      action={<Button variant="outlined" color="inherit" component={RouterLink} href={paths.dashboard.menus} startIcon={<Iconify icon="solar:copy-bold" />}>Plantillas de menú</Button>}
    >
      <DataTable
        paginate
        rowsPerPage={10}
        minWidth={860}
        emptyText={query ? 'Ningún cliente coincide' : 'Aún no tienes clientes con medidas'}
        toolbar={
          <Box sx={{ p: 2.5 }}>
            <TextField
              fullWidth
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cliente"
              slotProps={{
                htmlInput: { 'aria-label': 'Buscar cliente' },
                input: { startAdornment: <InputAdornment position="start"><Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} /></InputAdornment> },
              }}
            />
          </Box>
        }
        headCells={[{ id: 'client', label: 'Cliente' }, { id: 'phase', label: 'Fase' }, { id: 'target', label: 'Objetivo', align: 'right' }, { id: 'diet', label: 'Su dieta', align: 'right' }, { id: 'allergies', label: 'Alergias' }, { id: 'pdf' }]}
        rows={clients.map((client) => <ProgressProvider key={client.id} client={client}><DietRow /></ProgressProvider>)}
      />
    </Page>
  );
}

function DietRow() {
  const router = useRouter();
  const { client, state, diet, target } = useProgress();
  const links = paths.client(client.id);
  const days = diet.weeks.flatMap((_, week) => adaptedWeek(state, target, diet, week));
  const offered = days.reduce((total, d) => total + kcal(sumMacros(d.meals.map(diet.mealMacros))), 0) / days.length;
  const { clear, unchecked } = sortConflicts(diet, days.flatMap((d) => mealFoods(d.meals)), client.avoid);

  return (
    <TableRow {...clickableRow(`Ver la dieta de ${client.name}`, () => router.push(links.plan))}>
      <TableCell><ClientName client={client} /></TableCell>
      <TableCell>{PHASE_NAMES[state.phase]}</TableCell>
      <TableCell align="right">{num(target.average)} kcal</TableCell>
      <TableCell align="right">{Math.abs(offered - target.average) > MAX_GAP ? <Label color="warning">{num(offered)} kcal</Label> : `${num(offered)} kcal`}</TableCell>
      <TableCell>
        {clear.length ? (
          <Label color="error">Lleva {clear.length === 1 ? clear[0].name : `${clear.length} alimentos a evitar`}</Label>
        ) : unchecked.length ? (
          <Label color="warning">{unchecked.length === 1 ? '1 etiqueta' : `${unchecked.length} etiquetas`} sin comprobar</Label>
        ) : client.avoid ? 'Nada choca con lo apuntado' : 'Sin apuntar'}
      </TableCell>
      <TableCell align="right" onClick={(event) => event.stopPropagation()}>
        <Button size="small" color="inherit" variant="outlined" component={RouterLink} href={links.print} aria-label={`PDF de ${client.name}`} startIcon={<Iconify icon="solar:download-bold" />}>PDF</Button>
      </TableCell>
    </TableRow>
  );
}
