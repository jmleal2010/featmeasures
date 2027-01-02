'use client';

import type { GroupType, FoodPortion } from 'src/types/plan';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { num } from 'src/lib/format';
import { GROUPS } from 'src/lib/plan';
import { DashboardContent } from 'src/layouts/dashboard';
import { useDiet, useCurrentClient } from 'src/store/progress-context';

import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { AvoidLabels } from '../foods/allergens';

// ----------------------------------------------------------------------

type PageProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
};

export function Page({ title, description, action, children }: PageProps) {
  const client = useCurrentClient();
  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading={title}
        links={client ? [] : [{ name: 'Panel', href: paths.dashboard.root }, { name: title }]} // en un cliente ya lo dicen el menú y las pestañas
        action={action}
        sx={{ mb: description ? 2 : { xs: 3, md: 5 } }}
      />
      {description && (
        <Typography variant="body2" sx={{ mb: { xs: 3, md: 5 }, maxWidth: 720, color: 'text.secondary' }}>
          {description}
        </Typography>
      )}
      {children}
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------

/** Arriba del diálogo: qué falta para poder guardar */
export const MissingNote = ({ text }: { text: string | false }) => text && <Alert severity="info">Para guardar, {text}.</Alert>;

export function GroupDot({ type }: { type: GroupType }) {
  return (
    <Box
      component="span"
      role="img"
      aria-label={GROUPS[type].label}
      sx={{ mt: 0.75, width: 10, height: 10, flexShrink: 0, borderRadius: 0.5, bgcolor: GROUPS[type].color }}
    />
  );
}

export function GroupLegend() {
  return (
    <Box sx={{ gap: 2, display: 'flex', flexWrap: 'wrap' }}>
      {(Object.keys(GROUPS) as GroupType[]).map((type) => (
        <Box key={type} sx={{ gap: 0.75, display: 'flex' }}>
          <GroupDot type={type} />
          <Typography variant="body2">{GROUPS[type].label}</Typography>
        </Box>
      ))}
    </Box>
  );
}

type FoodRowProps = { type?: GroupType; foods: FoodPortion[]; label?: string; onEdit?: () => void };

export function FoodRow({ type, foods, label, onEdit }: FoodRowProps) {
  const diet = useDiet();
  const text = label ?? foods.map(diet.portionLabel).join(' + ');
  return (
    <Box component="li" sx={{ gap: 1, display: 'flex', ...(onEdit && { alignItems: 'center' }) }}>
      {type && <GroupDot type={type} />}
      <Typography variant="body2" sx={{ flexGrow: 1 }}>
        {text}
        <Box component="span" sx={{ ml: 1, gap: 0.5, display: 'inline-flex', flexWrap: 'wrap', verticalAlign: 'middle' }}><AvoidLabels foods={foods.map(([key]) => key)} /></Box>
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
        {num(diet.portionMacros(foods).p)} g P
      </Typography>
      {onEdit && <IconButton size="small" aria-label={`Editar ${text}`} onClick={onEdit}><Iconify icon="solar:pen-bold" width={16} /></IconButton>}
    </Box>
  );
}
