'use client';

import type { Mode } from './dialogs';
import type { MenuTemplate } from 'src/types/plan';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { num } from 'src/lib/format';
import { capital } from 'src/lib/food';
import { menuWeek } from 'src/lib/menus';
import { isTracked } from 'src/lib/coach';
import { createDiet } from 'src/lib/plan';
import { useCoach } from 'src/store/coach-context';
import { kcal, sumMacros } from 'src/lib/nutrition';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

import { Page } from '../common/ui';
import { copyMenu, MenuTemplateDialog } from './dialogs';

// ----------------------------------------------------------------------

/** Las mismas plantillas que se abren desde el menú de un cliente */
export function MenuTemplatesView() {
  const { state } = useCoach();
  const [mode, setMode] = useState<Mode>(null);
  const menus = state.menus ?? [];
  const create = <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setMode({ kind: 'new' })}>Nueva plantilla</Button>;

  return (
    <Page
      title="Plantillas de menú"
      description="Menús de cinco semanas para usar con cualquier cliente. Abre una para ver y cambiar sus comidas."
      action={create}
    >
      {menus.length ? (
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' } }}>
          {menus.map((menu) => <MenuCard key={menu.id} menu={menu} onMode={setMode} canApply={state.clients.some(isTracked)} />)}
        </Box>
      ) : (
        <EmptyContent filled title="No hay plantillas" description="Crea la primera a partir del menú base o del de un cliente." action={<Box sx={{ mt: 3 }}>{create}</Box>} sx={{ py: 8 }} />
      )}
      <MenuTemplateDialog mode={mode} onMode={setMode} />
    </Page>
  );
}

function MenuCard({ menu, onMode, canApply }: { menu: MenuTemplate; onMode: (mode: Mode) => void; canApply: boolean }) {
  const { diet, monday, average } = useMemo(() => {
    const own = createDiet(menu.diet);
    const days = own.weeks.flatMap((_, week) => menuWeek(own, week));
    return { diet: own, monday: days[0], average: days.reduce((total, d) => total + kcal(sumMacros(d.meals.map(own.mealMacros))), 0) / days.length };
  }, [menu]);

  return (
    <Card sx={{ p: 3, gap: 2, display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
        <Typography variant="h6" component="h2" sx={{ minWidth: 0, flexGrow: 1, overflowWrap: 'anywhere' }}>{menu.name}</Typography>
        <Tooltip title="Crear otra a partir de esta"><IconButton aria-label={`Duplicar ${menu.name}`} onClick={() => onMode({ kind: 'edit', menu: copyMenu(menu) })}><Iconify icon="solar:copy-bold" /></IconButton></Tooltip>
        <Tooltip title="Borrar"><IconButton color="error" aria-label={`Borrar ${menu.name}`} onClick={() => onMode({ kind: 'delete', menu })}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton></Tooltip>
      </Box>
      {menu.description && <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>{menu.description}</Typography>}
      <Typography variant="subtitle2">{num(average)} kcal de referencia al día</Typography>
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>El primer lunes</Typography>
        <Box component="ul" sx={{ p: 0, m: 0, mt: 0.5, gap: 0.5, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
          {monday.meals.map((meal, i) => (
            <Typography key={i} component="li" variant="body2" noWrap><strong>{meal.time}</strong> {capital(meal.items.map((item) => item.label ?? item.foods.map(([key]) => diet.foods[key].name).join(' y ')).join(', '))}</Typography>
          ))}
        </Box>
      </Box>
      <Button fullWidth size="large" variant="contained" color="inherit" component={RouterLink} href={paths.menu(menu.id)} aria-label={`Ver y cambiar ${menu.name}`}>Ver y cambiar</Button>
      <Button fullWidth size="large" variant="outlined" color="inherit" disabled={!canApply} startIcon={<Iconify icon="solar:import-bold" />} aria-label={`Aplicar ${menu.name} a un cliente`} onClick={() => onMode({ kind: 'apply', menu })}>Aplicar a un cliente</Button>
    </Card>
  );
}
