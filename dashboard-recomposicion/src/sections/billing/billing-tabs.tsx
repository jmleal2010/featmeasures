'use client';

import { usePathname } from 'next/navigation';

import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

const PAGES = [
  { title: 'Cobros', path: paths.dashboard.billing },
  { title: 'Suscripciones', path: paths.dashboard.subscriptions },
  { title: 'Tarifas', path: paths.dashboard.plans },
];

/** Todo el negocio en un sitio. Cada pestaña conserva su dirección. */
export function BillingTabs() {
  const path = usePathname().replace(/\/$/, '');
  return (
    <Tabs value={PAGES.find((p) => p.path === path)?.path ?? false} variant="scrollable" allowScrollButtonsMobile aria-label="Negocio" sx={{ mb: 3 }}>
      {PAGES.map((p) => <Tab key={p.path} component={RouterLink} href={p.path} value={p.path} label={p.title} />)}
    </Tabs>
  );
}
