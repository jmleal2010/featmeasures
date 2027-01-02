'use client';

import type { MenuTemplate } from 'src/types/plan';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { createDiet } from 'src/lib/plan';
import { newId, isTracked } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { menuOf, putMenu, menuFoods } from 'src/lib/menus';
import { ProgressProvider } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

import { Page } from '../common/ui';
import { MenuForm, ApplyMenu, DeleteMenu } from '../plan/menus-dialog';

// ----------------------------------------------------------------------

type Mode = { kind: 'new' } | { kind: 'edit' | 'apply' | 'delete'; menu: MenuTemplate } | null;

/** Las mismas plantillas que se abren desde el menú de un cliente */
export function MenuTemplatesView() {
  const { state, update } = useCoach();
  const [mode, setMode] = useState<Mode>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const clients = state.clients.filter(isTracked);
  const client = clients.find((c) => c.id === clientId);
  const menus = state.menus ?? [];
  const close = () => {
    setMode(null);
    setClientId(null);
  };
  const create = () => setMode({ kind: 'new' });

  const save = (menu: MenuTemplate) => {
    update((prev) => ({ ...prev, menus: putMenu(prev.menus, menu) }));
    toast.success('Plantilla guardada');
    close();
  };

  const content = () => {
    if (mode?.kind === 'edit') return <MenuForm menu={mode.menu} isNew={!menus.some((m) => m.id === mode.menu.id)} onSave={save} onBack={close} />;
    if (mode?.kind === 'delete') return <DeleteMenu menu={mode.menu} onBack={close} />;
    if (mode?.kind === 'apply' && client) return <ProgressProvider client={client}><ApplyMenu menu={mode.menu} onBack={() => setClientId(null)} onClose={close} /></ProgressProvider>;
    if (!mode) return null;
    const isNew = mode.kind === 'new';
    return (
      <>
        <DialogTitle>{isNew ? 'Nueva plantilla' : `Aplicar «${mode.menu.name}»`}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>{isNew ? 'Se hace a partir del menú de un cliente. El suyo no cambia.' : 'Antes de cambiar nada verás cuántas kcal le daría y si choca con sus alergias.'}</Typography>
          <TextField
            select
            fullWidth
            label="Cliente"
            value=""
            onChange={(e) => {
              const picked = clients.find((c) => c.id === e.target.value);
              if (isNew && picked) setMode({ kind: 'edit', menu: { id: newId(), name: '', diet: menuOf(createDiet(picked.state.diet)) } });
              else setClientId(e.target.value);
            }}
          >
            {clients.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
          </TextField>
        </DialogContent>
        <DialogActions><Button variant="outlined" color="inherit" onClick={close}>Cancelar</Button></DialogActions>
      </>
    );
  };

  return (
    <Page
      title="Plantillas de menú"
      description="Menús de cinco semanas para usar con cualquier cliente. Cada uno recibe su copia, con las cantidades de su objetivo."
      action={!!clients.length && <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={create}>Nueva plantilla</Button>}
    >
      {menus.length ? (
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: 'repeat(3, 1fr)' } }}>
          {menus.map((menu) => (
            <Card key={menu.id} sx={{ p: 3, gap: 2, display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ gap: 1, display: 'flex', alignItems: 'flex-start' }}>
                <Typography variant="h6" component="h2" sx={{ minWidth: 0, flexGrow: 1, overflowWrap: 'anywhere' }}>{menu.name}</Typography>
                <IconButton aria-label={`Editar ${menu.name}`} onClick={() => setMode({ kind: 'edit', menu })}><Iconify icon="solar:pen-bold" /></IconButton>
                <IconButton color="error" aria-label={`Borrar ${menu.name}`} onClick={() => setMode({ kind: 'delete', menu })}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
              </Box>
              <Typography variant="body2" sx={{ flexGrow: 1, color: 'text.secondary', overflowWrap: 'anywhere' }}>{menu.description || `Con ${menuFoods(createDiet(menu.diet)).length} alimentos distintos.`}</Typography>
              <Button fullWidth size="large" variant="contained" color="inherit" disabled={!clients.length} startIcon={<Iconify icon="solar:import-bold" />} aria-label={`Aplicar ${menu.name} a un cliente`} onClick={() => setMode({ kind: 'apply', menu })}>Aplicar a un cliente</Button>
            </Card>
          ))}
        </Box>
      ) : (
        <EmptyContent filled title="No hay plantillas" description={clients.length ? 'Crea la primera a partir del menú de un cliente.' : 'Podrás crear la primera cuando tengas un cliente con medidas.'} sx={{ py: 8 }} />
      )}
      <Dialog open={!!mode} onClose={close} fullWidth maxWidth="sm">{content()}</Dialog>
    </Page>
  );
}
