'use client';

import type { Diet } from 'src/lib/plan';
import type { Macros } from 'src/types/progress';
import type { TrackedClient } from 'src/types/coach';
import type { DayGoals, MenuTemplate } from 'src/types/plan';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { newId } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { kcal, sumMacros } from 'src/lib/nutrition';
import { useProgress } from 'src/store/progress-context';
import { menuWeight, targetsWith } from 'src/lib/review';
import { PLAN, dayDelta, trainsOn, createDiet, adaptedWeek } from 'src/lib/plan';
import { goalOn, goalsOf, putMenu, menuFrom, applyMenu, menuFoods, filledDays, meanMacros, scaleMacros } from 'src/lib/menus';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { MissingNote } from '../common/ui';
import { MacroSummary } from '../common/macro-summary';
import { AllergyNote, useAvoidCheck } from '../foods/allergens';

type Props = { open: boolean; onClose: () => void };
type Mode = { kind: 'edit' | 'apply' | 'delete'; menu: MenuTemplate } | null;

/** Plantillas de menú semanal: guardar el de este cliente, ponerle otro o gestionarlas */
export function MenusDialog({ open, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      {open && <Menus onClose={onClose} />}
    </Dialog>
  );
}

function Menus({ onClose }: { onClose: () => void }) {
  const { state, update } = useCoach();
  const { client } = useProgress();
  const [mode, setMode] = useState<Mode>(null);
  const menus = state.menus ?? [];
  const back = () => setMode(null);

  if (mode?.kind === 'apply') return <ApplyMenu menu={mode.menu} onBack={back} onClose={onClose} />;
  if (mode?.kind === 'edit') {
    return (
      <MenuForm
        menu={mode.menu}
        isNew={!menus.some((m) => m.id === mode.menu.id)}
        onBack={back}
        onSave={(menu) => {
          update((prev) => ({ ...prev, menus: putMenu(prev.menus, menu) }));
          toast.success('Plantilla guardada');
          back();
        }}
      />
    );
  }
  if (mode?.kind === 'delete') return <DeleteMenu menu={mode.menu} onBack={back} />;
  return (
    <>
      <DialogTitle>Plantillas de menú</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>Menús semanales para usar con cualquier cliente. Cada uno recibe su copia, con las cantidades de su objetivo.</Typography>
        <Box component="ul" sx={{ p: 0, m: 0, gap: 1.5, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
          {menus.map((menu) => (
            <Box component="li" key={menu.id} sx={{ p: 2, gap: 1, display: 'flex', flexWrap: 'wrap', borderRadius: 1.5, alignItems: 'center', bgcolor: 'background.neutral' }}>
              <Box sx={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography variant="subtitle2">{menu.name}</Typography>
                {menu.description && <Typography variant="body2" sx={{ color: 'text.secondary' }}>{menu.description}</Typography>}
              </Box>
              <Button size="small" variant="outlined" color="inherit" component={RouterLink} href={paths.menu(menu.id)} aria-label={`Ver ${menu.name}`}>Ver</Button>
              <Button size="small" variant="contained" aria-label={`Aplicar ${menu.name}`} onClick={() => setMode({ kind: 'apply', menu })}>Aplicar</Button>
              <IconButton aria-label={`Editar ${menu.name}`} onClick={() => setMode({ kind: 'edit', menu })}><Iconify icon="solar:pen-bold" /></IconButton>
              <IconButton color="error" aria-label={`Borrar ${menu.name}`} onClick={() => setMode({ kind: 'delete', menu })}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
            </Box>
          ))}
          {!menus.length && <Alert component="li" severity="info">Aún no tienes ninguna. Guarda el menú de {client.name} como la primera.</Alert>}
        </Box>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button variant="soft" color="primary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setMode({ kind: 'edit', menu: clientMenu(client) })}>Guardar el menú actual</Button>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </>
  );
}

export function DeleteMenu({ menu, onBack }: { menu: MenuTemplate; onBack: () => void }) {
  const { update } = useCoach();
  return (
    <>
      <DialogTitle>Borrar plantilla</DialogTitle>
      <DialogContent sx={{ typography: 'body2' }}>Se borrará «{menu.name}». Los clientes que ya la usan conservan su menú.</DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onBack}>Cancelar</Button>
        <Button
          variant="contained"
          color="error"
          onClick={() => {
            update((prev) => ({ ...prev, menus: prev.menus?.filter((m) => m.id !== menu.id) }));
            toast.success('Plantilla borrada');
            onBack();
          }}
        >
          Borrar
        </Button>
      </DialogActions>
    </>
  );
}

/** Una plantilla nueva con el menú de un cliente tal como lo ve ahora, y sus objetivos */
export function clientMenu({ state }: TrackedClient): MenuTemplate {
  const diet = createDiet(state.diet);
  const target = targetsWith(state, { weight: menuWeight(state), adjustment: state.adjustment });
  const macros = ({ p, c, f }: Macros): Macros => ({ p, c, f });
  return {
    id: newId(),
    name: '',
    goals: { training: macros(target.training), rest: macros(target.rest) },
    diet: menuFrom(diet, diet.weeks.map((_, week) => adaptedWeek(state, target, diet, week))),
  };
}

type FormProps = { menu: MenuTemplate; isNew: boolean; onSave: (menu: MenuTemplate) => void; onBack: () => void };

const withCycle = ({ cycle: _, ...diet }: MenuTemplate['diet'], cycle: number) => (cycle < PLAN.weeks.length ? { ...diet, cycle } : diet);

const whole = (text: string) => (/^\d+$/.test(text) ? Number(text) : NaN);
const splitOf = (m: Macros) => ({ p: String(Math.round((m.p * 400) / kcal(m))), f: String(Math.round((m.f * 900) / kcal(m))) });

export function MenuForm({ menu, isNew, onSave, onBack }: FormProps) {
  const goals = useMemo(() => goalsOf(menu, createDiet(menu.diet)), [menu]);
  const [name, setName] = useState(menu.name);
  const [cycle, setCycle] = useState(menu.diet.cycle ?? PLAN.weeks.length);
  const [description, setDescription] = useState(menu.description ?? '');
  const initial = goals ? { training: String(Math.round(kcal(goals.training))), rest: String(Math.round(kcal(goals.rest))), ...splitOf(goals.training) } : { training: '', rest: '', p: '30', f: '25' };
  const [goal, setGoal] = useState(initial);
  const fromClient = isNew && Object.values(menu.diet.days ?? {}).some((d) => d.meals.length);

  const [training, rest, p, f] = [whole(goal.training), goal.rest ? whole(goal.rest) : whole(goal.training), whole(goal.p), whole(goal.f)];
  const carbs = 100 - p - f;
  const badGoal = !!goal.training && !([training, rest].every((v) => v >= 500 && v <= 10000) && carbs >= 0);

  const nextGoals = (): DayGoals | undefined => {
    if (!goal.training) return undefined;
    if (goals && JSON.stringify(goal) === JSON.stringify(initial)) return goals;
    const split = (total: number): Macros => ({ p: (total * p) / 400, c: (total * carbs) / 400, f: (total * f) / 900 });
    // Si no se toca el reparto, cada tipo de día conserva el suyo
    const same = goals && goal.p === initial.p && goal.f === initial.f;
    return same ? { training: scaleMacros(goals.training, training / kcal(goals.training)), rest: scaleMacros(goals.rest, rest / kcal(goals.rest)) } : { training: split(training), rest: split(rest) };
  };
  const field = (key: keyof typeof initial, label: string, helperText?: string) => (
    <TextField label={label} value={goal[key]} helperText={helperText} onChange={(e) => setGoal({ ...goal, [key]: e.target.value.trim() })} slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 5 } }} />
  );

  return (
    <>
      <DialogTitle>{isNew ? 'Guardar como plantilla' : 'Editar plantilla'}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <MissingNote text={(!name.trim() && 'ponle un nombre') || (badGoal && 'revisa el objetivo: entre 500 y 10.000 kcal, y proteína y grasas que no pasen del 100 %')} />
          {fromClient && <Alert severity="info">Se guardan todas sus semanas, con sus comidas y alimentos. No lleva el nombre del cliente, sus notas ni sus alergias, pero revisa que no estén escritos en el nombre de una comida o un plato.</Alert>}
          <TextField autoFocus label="Nombre" value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
          <TextField label="Descripción (opcional)" multiline minRows={2} value={description} onChange={(e) => setDescription(e.target.value)} slotProps={{ htmlInput: { maxLength: 300 } }} />
          <TextField select label="Se repite cada" value={cycle} onChange={(e) => setCycle(Number(e.target.value))} helperText="Las semanas que dejes fuera no se borran">
            {PLAN.weeks.map((_, i) => <MenuItem key={i} value={i + 1}>{i ? `${i + 1} semanas` : 'Semana'}</MenuItem>)}
          </TextField>
          <div>
            <Typography variant="subtitle2">Objetivo (opcional)</Typography>
            <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>Te avisa si un día se pasa o se queda corto en más de un 10 %. No impide guardar nada.</Typography>
            <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
              {field('training', 'Kcal al día')}
              {field('rest', 'Kcal en descanso', 'Vacío, las mismas')}
              {goal.training && field('p', 'Proteína (%)')}
              {goal.training && field('f', 'Grasas (%)', carbs >= 0 ? `Carbohidratos: ${carbs} %` : undefined)}
            </Box>
          </div>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onBack}>Volver</Button>
        <Button variant="contained" disabled={!name.trim() || badGoal} onClick={() => onSave({ ...menu, name: name.trim(), description: description.trim() || undefined, goals: nextGoals(), diet: withCycle(menu.diet, cycle) })}>Guardar</Button>
      </DialogActions>
    </>
  );
}

/** La dieta de un cliente con el menú de una plantilla, en las cantidades de su objetivo */
export function menuForClient(state: TrackedClient['state'], template: Diet) {
  const target = targetsWith(state, { weight: menuWeight(state), adjustment: state.adjustment });
  return applyMenu(state.diet ?? {}, createDiet(state.diet), template, (day, asRest) => {
    const rest = !trainsOn(state, day);
    return { goal: goalOn(target, rest), delta: dayDelta(target, asRest, rest) };
  });
}

export function ApplyMenu({ menu, onBack, onClose }: { menu: MenuTemplate; onBack: () => void; onClose: () => void }) {
  const { client, state, target, updateDiet } = useProgress();
  const template = useMemo(() => createDiet(menu.diet), [menu]);
  const custom = useMemo(() => menuForClient(state, template), [state, template]);
  const next = useMemo(() => createDiet(custom), [custom]);
  const { blocked, notice } = useAvoidCheck({ diet: next, avoid: client.avoid, foods: menuFoods(next) });
  const days = next.weeks.flatMap((_, week) => adaptedWeek(state, target, next, week));
  const offered = meanMacros(days.map((d) => sumMacros(d.meals.map(next.mealMacros))));
  const filled = filledDays(template).length;
  const empty = days.length - filled;

  return (
    <>
      <DialogTitle>Aplicar «{menu.name}»</DialogTitle>
      <DialogContent>
        <Box sx={{ gap: 2, display: 'flex', flexDirection: 'column' }}>
          {notice}
          <Alert severity="warning">
            {filled ? `Sustituye ${empty ? `${filled} de los ${days.length} días` : 'todos los días'} del menú de ${client.name}. Si quieres conservar el que tiene, guárdalo antes como plantilla. Sus alimentos y comidas no se borran.` : 'Esta plantilla está vacía: ponle alguna comida antes de aplicarla.'}
          </Alert>
          {filled > 0 && empty > 0 && <Alert severity="info">{empty === 1 ? 'Hay un día sin comidas' : `Hay ${empty} días sin comidas`} en la plantilla: ahí se queda lo que {client.name} ya tiene.</Alert>}
          {filled > 0 && (
            <div>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Lo que recibirá {client.name}, de media al día</Typography>
              <MacroSummary macros={offered} goal={meanMacros(days.map((d) => goalOn(target, d.rest)))} />
            </div>
          )}
          {!client.avoid && <AllergyNote foods={[]} />}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onBack}>Volver</Button>
        <Button
          variant="contained"
          disabled={blocked || !filled}
          onClick={() => {
            updateDiet(() => custom);
            toast.success('Menú sustituido');
            onClose();
          }}
        >
          Sustituir menú
        </Button>
      </DialogActions>
    </>
  );
}
