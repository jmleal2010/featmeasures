'use client';

import { usePathname } from 'next/navigation';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { canSee } from 'src/lib/roles';
import { isTracked } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { DashboardContent } from 'src/layouts/dashboard';
import { ProgressProvider } from 'src/store/progress-context';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';

import { useAccess } from 'src/auth/session';

import { StatusMenu } from './status-menu';
import { useClientPanel } from './client-panel';
import { PendingClient } from './pending-client';
import { PlanLabel, ClientAvatar } from './parts';

// ----------------------------------------------------------------------

/** Cabecera y pestañas de la ficha completa: cada pantalla trabaja con este cliente */
export function ClientLayout({ id, children }: { id: string; children: React.ReactNode }) {
  const { state } = useCoach();
  const { role } = useAccess();
  const pathname = usePathname().replace(/\/$/, '');
  const openPanel = useClientPanel();
  const client = state.clients.find((c) => c.id === id);

  if (!client) {
    return (
      <DashboardContent maxWidth="xl">
        <EmptyContent
          filled
          title="Este cliente no existe"
          description="Puede que lo hayas borrado."
          action={<Button variant="contained" component={RouterLink} href={paths.dashboard.clients} sx={{ mt: 3 }}>Ver clientes</Button>}
        />
      </DashboardContent>
    );
  }

  const links = paths.client(id);
  const tabs = [
    ['Resumen', links.root],
    ['Progreso', links.progress],
    ['Hábitos', links.habits],
    ['Insignias', links.badges],
    ['Menú semanal', links.plan],
    ['Bloques y platos', links.blocks],
    ['Alimentos', links.foods],
    ['Micronutrientes', links.micros],
    ['Rutina', links.routine],
    ['Objetivo y fases', links.goal],
    ['Historial y fotos', links.history],
    ['Calculadora', links.calculator],
    ['Archivos y copia', links.files],
    ['Configuración', links.settings],
  ].filter(([, href]) => canSee(role, href));

  const header = (
    <Box sx={{ gap: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
      <ClientAvatar client={client} sx={{ width: 48, height: 48 }} />
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="h5" component="p">{client.name}</Typography>
        <Box sx={{ mt: 0.5, gap: 0.75, display: 'flex' }}><PlanLabel client={client} /><StatusMenu client={client} /></Box>
      </Box>
      <Button variant="outlined" color="inherit" startIcon={<Iconify icon="solar:eye-bold" />} onClick={() => openPanel(id)}>Ficha rápida</Button>
    </Box>
  );

  if (!isTracked(client)) {
    return (
      <DashboardContent maxWidth="xl">
        {header}
        <Box sx={{ mt: 4, maxWidth: 640 }}><PendingClient client={client} /></Box>
      </DashboardContent>
    );
  }

  return (
    <ProgressProvider client={client}>
      <DashboardContent maxWidth="xl" sx={{ pb: 0, flex: '0 0 auto' }}>
        {header}
        <Tabs value={tabs.some(([, href]) => href === pathname) ? pathname : pathname === links.print ? (canSee(role, links.plan) ? links.plan : links.routine) : links.root} variant="scrollable" allowScrollButtonsMobile aria-label="Secciones del cliente" sx={{ mt: 2 }}>
          {tabs.map(([label, href]) => <Tab key={href} value={href} label={label} component={RouterLink} href={href} />)}
        </Tabs>
      </DashboardContent>
      <Box key={id} sx={{ display: 'flex', flex: '1 1 auto', flexDirection: 'column', '--layout-dashboard-content-pt': '24px' }}>{children}</Box>
    </ProgressProvider>
  );
}
