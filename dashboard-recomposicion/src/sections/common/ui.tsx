'use client';

import type { GroupType, FoodPortion } from 'src/types/plan';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { num } from 'src/lib/format';
import { DashboardContent } from 'src/layouts/dashboard';
import { GROUPS, portionLabel, portionMacros } from 'src/lib/plan';

import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';


// ----------------------------------------------------------------------

type PageProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
};

export function Page({ title, description, action, children }: PageProps) {
  return (
    <DashboardContent maxWidth="xl">
      <CustomBreadcrumbs
        heading={title}
        links={[{ name: 'Panel', href: paths.dashboard.root }, { name: title }]}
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

type FoodRowProps = { type?: GroupType; foods: FoodPortion[]; label?: string };

export function FoodRow({ type, foods, label }: FoodRowProps) {
  return (
    <Box component="li" sx={{ gap: 1, display: 'flex' }}>
      {type && <GroupDot type={type} />}
      <Typography variant="body2" sx={{ flexGrow: 1 }}>
        {label ?? foods.map(portionLabel).join(' + ')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
        {num(portionMacros(foods).p)} g P
      </Typography>
    </Box>
  );
}
