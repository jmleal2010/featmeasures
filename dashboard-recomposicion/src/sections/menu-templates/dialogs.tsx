'use client';

import type { MenuTemplate } from 'src/types/plan';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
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

import { num } from 'src/lib/format';
import { createDiet } from 'src/lib/plan';
import { newId, isTracked } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { kcal, sumMacros } from 'src/lib/nutrition';
import { ProgressProvider } from 'src/store/progress-context';
import { menuOf, putMenu, emptyMenu, menuGoals, scaleMenu, filledDays, meanMacros } from 'src/lib/menus';

import { toast } from 'src/components/snackbar';

import { MissingNote } from '../common/ui';
import { MacroSummary } from '../common/macro-summary';
import { MenuForm, ApplyMenu, clientMenu, DeleteMenu } from '../plan/menus-dialog';

// ----------------------------------------------------------------------

export type Mode = { kind: 'new' } | { kind: 'edit' | 'apply' | 'scale' | 'delete'; menu: MenuTemplate } | null;

/** Otra igual, para hacer una variante */
export const copyMenu = (menu: MenuTemplate): MenuTemplate => ({ ...structuredClone(menu), id: newId(), name: `${menu.name} (copia)`.slice(0, 60) });

const BASE = 'base';
const EMPTY = 'vacia';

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
  if (mode.kind === 'scale') return <ScaleForm menu={mode.menu} onNext={(menu) => onMode({ kind: 'edit', menu })} onBack={close} />;
  if (mode.kind === 'delete') return <DeleteMenu menu={mode.menu} onBack={close} />;
  if (mode.kind === 'apply' && client) return <ProgressProvider client={client}><ApplyMenu menu={mode.menu} onBack={() => setClientId('')} onClose={close} /></ProgressProvider>;

  const isNew = mode.kind === 'new';
  const pick = (id: string) => {
    if (!isNew) return setClientId(id);
    const source = clients.find((c) => c.id === id);
    if (source) return onMode({ kind: 'edit', menu: clientMenu(source) });
    const base = createDiet();
    return onMode({ kind: 'edit', menu: { id: newId(), name: '', ...(id === EMPTY ? { diet: emptyMenu() } : { diet: menuOf(base), goals: menuGoals(base) }) } });
  };
  return (
    <>
      <DialogTitle>{isNew ? 'Nueva plantilla' : `Aplicar «${mode.menu.name}»`}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>{isNew ? 'Empieza de cero o parte de un menú ya hecho, que no se toca. Luego podrás cambiar cualquier comida.' : 'Antes de cambiar nada verás cuántas kcal le daría y si choca con sus alergias.'}</Typography>
        <TextField select fullWidth label={isNew ? 'Partir de' : 'Cliente'} value="" onChange={(e) => pick(e.target.value)}>
          {isNew && <MenuItem value={EMPTY}>Vacía, desde cero</MenuItem>}
          {isNew && <MenuItem value={BASE}>Menú base de FitMeasures</MenuItem>}
          {clients.map((c) => <MenuItem key={c.id} value={c.id}>{isNew ? `Menú de ${c.name}` : c.name}</MenuItem>)}
        </TextField>
      </DialogContent>
      <DialogActions><Button variant="outlined" color="inherit" onClick={close}>Cancelar</Button></DialogActions>
    </>
  );
}

const averageOf = (menu: Pick<MenuTemplate, 'diet'>) => {
  const diet = createDiet(menu.diet);
  return meanMacros(filledDays(diet).map((d) => sumMacros(d.meals.map(diet.mealMacros))));
};

/** Otra plantilla igual con más o menos kcal. Se ve cómo queda antes de crearla. */
function ScaleForm({ menu, onNext, onBack }: { menu: MenuTemplate; onNext: (menu: MenuTemplate) => void; onBack: () => void }) {
  const now = useMemo(() => averageOf(menu), [menu]);
  const [text, setText] = useState('');
  const wanted = /^\d+$/.test(text) ? Number(text) : 0;
  const ok = wanted >= 500 && wanted <= 10000;
  const next = useMemo(() => (ok ? scaleMenu(menu, wanted) : null), [menu, wanted, ok]);
  const change = ok ? Math.round((wanted / kcal(now) - 1) * 100) : 0;

  return (
    <>
      <DialogTitle>Variante de «{menu.name}»</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <MissingNote text={!ok && 'escribe las kcal, entre 500 y 10.000'} />
          {Math.abs(change) > 30 && <Alert severity="warning">Es un cambio del {num(Math.abs(change))} %: revisa las raciones, porque alguna puede quedar demasiado {change > 0 ? 'grande' : 'pequeña'}.</Alert>}
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Crea otra con las mismas comidas y la misma proporción de macros. Para dársela a un cliente no hace falta: al aplicarla ya se ajusta a su objetivo.</Typography>
          <TextField autoFocus label="Kcal de media al día" value={text} helperText={`Ahora da ${num(kcal(now))}`} onChange={(e) => setText(e.target.value.trim())} slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 5 } }} />
          {next && (
            <div>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Así queda, de media al día ({change > 0 && '+'}{num(change)} %)</Typography>
              <MacroSummary macros={averageOf(next)} />
            </div>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onBack}>Cancelar</Button>
        <Button variant="contained" disabled={!next} onClick={() => next && onNext({ ...copyMenu(menu), ...next, name: `${menu.name.slice(0, 45)} · ${num(wanted)} kcal` })}>Continuar</Button>
      </DialogActions>
    </>
  );
}
