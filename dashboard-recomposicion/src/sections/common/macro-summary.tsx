'use client';

import type { BoxProps } from '@mui/material/Box';
import type { Macros } from 'src/types/progress';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { num } from 'src/lib/format';
import { kcal } from 'src/lib/nutrition';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

const MARGIN = 0.1;

/** Cuánto se sale un día de su objetivo, en kcal. 0 si está a menos del 10 %. Solo avisa: nunca impide guardar. */
export function kcalGap(total: number, goal?: number) {
  const gap = goal ? total - goal : 0;
  return goal && Math.abs(gap) > goal * MARGIN ? gap : 0;
}

export const gapText = (gap: number) => (gap > 0 ? `Se pasa ${num(gap)} kcal` : `Faltan ${num(-gap)} kcal`);

const ROWS = [
  { key: 'p', name: 'Proteína', color: 'primary', perGram: 4 },
  { key: 'c', name: 'Carbos', color: 'warning', perGram: 4 },
  { key: 'f', name: 'Grasas', color: 'info', perGram: 9 },
] as const;

/** Kcal y macros de un vistazo. Con objetivo, las barras dicen cuánto se lleva; sin él, qué parte de las kcal es cada macro. */
export function MacroSummary({ macros, goal, sx, ...other }: BoxProps & { macros: Macros; goal?: Macros }) {
  const total = kcal(macros);
  const wanted = goal && kcal(goal);
  const gap = kcalGap(total, wanted);
  return (
    <Box sx={[{ gap: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end' }, ...(Array.isArray(sx) ? sx : [sx])]} {...other}>
      <Box sx={{ flex: '1 1 190px' }}>
        <Box sx={{ mb: 1, gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="h4" component="span">{num(total)}</Typography>
          <Typography variant="body2" component="span" sx={{ color: 'text.secondary' }}>{wanted ? `de ${num(wanted)} kcal` : 'kcal'}</Typography>
          {!!wanted && !!total && (
            <Label color={gap ? 'warning' : 'success'} startIcon={<Iconify icon={gap ? 'solar:danger-triangle-bold' : 'eva:checkmark-fill'} />}>{gap ? gapText(gap) : 'En su objetivo'}</Label>
          )}
        </Box>
        {!!wanted && <LinearProgress variant="determinate" color={gap ? 'warning' : 'success'} value={Math.min(100, (total / wanted) * 100)} aria-label={`${num(total)} de ${num(wanted)} kcal`} sx={{ height: 8 }} />}
      </Box>
      <Box sx={{ gap: 1.5, display: 'grid', flex: '2 1 230px', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {ROWS.map(({ key, name, color, perGram }) => {
          const share = total ? ((macros[key] * perGram) / total) * 100 : 0;
          return (
            <div key={key}>
              <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>{name}</Typography>
              <Typography variant="subtitle2" component="div">{num(macros[key])} g <Box component="span" sx={{ typography: 'caption', color: 'text.secondary' }}>{num(share)} %</Box></Typography>
              {goal && <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>de {num(goal[key])} g</Typography>}
              <LinearProgress variant="determinate" color={color} value={Math.min(100, goal ? (macros[key] / (goal[key] || 1)) * 100 : share)} aria-label={`${name}: ${num(macros[key])} g`} sx={{ mt: 0.5, height: 6 }} />
            </div>
          );
        })}
      </Box>
    </Box>
  );
}
