'use client';

import type { MenuTemplate } from 'src/types/plan';

import { useState } from 'react';

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { createDiet } from 'src/lib/plan';
import { menuOf, putMenu } from 'src/lib/menus';
import { newId, isTracked } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { ProgressProvider } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';

import { MenuForm, ApplyMenu, DeleteMenu } from '../plan/menus-dialog';

// ----------------------------------------------------------------------

export type Mode = { kind: 'new' } | { kind: 'edit' | 'apply' | 'delete'; menu: MenuTemplate } | null;

/** Otra igual, para hacer una variante */
export const copyMenu = (menu: MenuTemplate): MenuTemplate => ({ ...structuredClone(menu), id: newId(), name: `${menu.name} (copia)`.slice(0, 60) });

const BASE = 'base';

/** Crear, renombrar, aplicar o borrar una plantilla */
export function MenuTemplateDialog({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  return <Dialog open={!!mode} onClose={() => onMode(null)} fullWidth maxWidth="sm">{mode && <Content mode={mode} onMode={onMode} />}</Dialog>;
}

function Content({ mode, onMode }: { mode: NonNullable<Mode>; onMode: (mode: Mode) => void }) {
  const router = useRouter();
  const { state, update } = useCoach();
  const [clientId, setClientId] = useState('');
  const clients = state.clients.filter(isTracked);
  const client = clients.find((c) => c.id === clientId);
  const close = () => onMode(null);

  if (mode.kind === 'edit') {
    const isNew = !state.menus?.some((m) => m.id === mode.menu.id);
    const save = (menu: MenuTemplate) => {
      update((prev) => ({ ...prev, menus: putMenu(prev.menus, menu) }));
      toast.success('Plantilla guardada');
      close();
      if (isNew) router.push(paths.menu(menu.id));
    };
    return <MenuForm menu={mode.menu} isNew={isNew} onSave={save} onBack={close} />;
  }
  if (mode.kind === 'delete') return <DeleteMenu menu={mode.menu} onBack={close} />;
  if (mode.kind === 'apply' && client) return <ProgressProvider client={client}><ApplyMenu menu={mode.menu} onBack={() => setClientId('')} onClose={close} /></ProgressProvider>;

  const isNew = mode.kind === 'new';
  const pick = (id: string) => {
    if (!isNew) return setClientId(id);
    const source = clients.find((c) => c.id === id);
    return onMode({ kind: 'edit', menu: { id: newId(), name: '', diet: menuOf(createDiet(source?.state.diet)) } });
  };
  return (
    <>
      <DialogTitle>{isNew ? 'Nueva plantilla' : `Aplicar «${mode.menu.name}»`}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>{isNew ? 'Elige de qué menú partir. Luego podrás cambiar cualquier comida, y el menú de partida no se toca.' : 'Antes de cambiar nada verás cuántas kcal le daría y si choca con sus alergias.'}</Typography>
        <TextField select fullWidth label={isNew ? 'Partir de' : 'Cliente'} value="" onChange={(e) => pick(e.target.value)}>
          {isNew && <MenuItem value={BASE}>Menú base de FitMeasures</MenuItem>}
          {clients.map((c) => <MenuItem key={c.id} value={c.id}>{isNew ? `Menú de ${c.name}` : c.name}</MenuItem>)}
        </TextField>
      </DialogContent>
      <DialogActions><Button variant="outlined" color="inherit" onClick={close}>Cancelar</Button></DialogActions>
    </>
  );
}
