'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { useProgress } from 'src/store/progress-context';
import { PLAN, GROUPS, adaptDish, adaptPortion, portionMacros } from 'src/lib/plan';

import { Iconify } from 'src/components/iconify';

import { Page, FoodRow } from '../common/ui';
import { AdaptedNotice } from '../common/adapted-notice';
import { AccentShape, MacroLabels } from '../common/widgets';

const GROUP_ICONS = {
  P: 'solar:dumbbell-large-minimalistic-bold',
  V: 'solar:medical-kit-bold',
  H: 'solar:electric-refueling-bold',
  F: 'solar:heart-bold',
  G: 'solar:box-minimalistic-bold',
} as const;

export function BlocksView() {
  const [index, setIndex] = useState(0);
  const { menuDelta } = useProgress();
  const block = PLAN.blocks[index];
  const dishes = block.dishes.map((d) => ({ ...d, items: adaptDish(block.id, d.items, menuDelta) }));
  return (
    <Page
      title="Bloques y platos"
      description="Cada bloque es una combinación: elige las opciones que quieras de cada grupo. Las cantidades se recalculan con tu última medición y tu fase."
    >
      <AdaptedNotice sx={{ mb: 3 }} />
      <Tabs value={index} onChange={(_, v) => setIndex(v)} variant="scrollable" aria-label="Bloque" sx={{ mb: 3 }}>
        {PLAN.blocks.map((b) => <Tab key={b.id} label={b.name} />)}
      </Tabs>
      <Typography variant="h5" component="h2" sx={{ mb: 3 }}>{block.when}</Typography>
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        {block.groups.map((g) => (
          <Card key={g.type}>
            <CardHeader
              avatar={<Box sx={{ width: 40, height: 40, display: 'flex', borderRadius: 1.25, alignItems: 'center', justifyContent: 'center', color: 'common.white', bgcolor: GROUPS[g.type].color }}><Iconify icon={GROUP_ICONS[g.type]} width={24} /></Box>}
              title={GROUPS[g.type].label}
              subheader={g.type === 'V' ? 'La que quieras: brócoli, judías verdes, ensalada, calabacín…' : g.pick === 2 ? 'Elige 2 opciones distintas' : 'Elige 1 opción'}
            />
            <Stack component="ul" spacing={1} sx={{ p: 3, m: 0, listStyle: 'none' }}>
              {g.options.map((foods, i) => <FoodRow key={i} foods={adaptPortion(block.id, g.type, foods, menuDelta)} />)}
            </Stack>
          </Card>
        ))}
      </Box>
      <Typography variant="h5" component="h2" sx={{ mt: 5, mb: 3 }}>Platos con este bloque</Typography>
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(3, 1fr)' } }}>
        {dishes.map((dish) => (
          <Card key={dish.name} sx={{ p: 3 }}>
            <Typography variant="subtitle1">{dish.name}</Typography>
            <Box sx={{ mt: 1 }}><MacroLabels macros={portionMacros(dish.items)} /></Box>
            <Stack component="ul" spacing={0.75} sx={{ p: 0, m: 0, mt: 1.5, listStyle: 'none' }}>
              {dish.items.map((item) => <FoodRow key={item[0]} foods={[item]} />)}
            </Stack>
            {dish.tip && <Typography variant="body2" sx={{ mt: 2, p: 1.5, borderRadius: 1, color: 'text.secondary', bgcolor: 'background.neutral' }}>{dish.tip}</Typography>}
            <AccentShape color="primary" />
          </Card>
        ))}
      </Box>
    </Page>
  );
}
