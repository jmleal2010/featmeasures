'use client';

import type { Client } from 'src/types/coach';
import type { ClientSection } from 'src/lib/client-sections';

import { usePathname } from 'next/navigation';
import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Menu from '@mui/material/Menu';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { isTracked } from 'src/lib/coach';
import { CONFIG } from 'src/global-config';
import { useCoach } from 'src/store/coach-context';
import { DashboardContent } from 'src/layouts/dashboard';
import { ProgressProvider } from 'src/store/progress-context';
import { openSection, clientSections } from 'src/lib/client-sections';

import { Iconify } from 'src/components/iconify';
import { SvgColor } from 'src/components/svg-color';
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
  const pathname = usePathname();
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

  const sections = clientSections(id, role);
  const { section, page } = openSection(sections, id, pathname);

  const header = (
    <Box sx={{ gap: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
      <ClientAvatar client={client} sx={{ width: 48, height: 48 }} />
      <Box sx={{ flexGrow: 1 }}>
        <ClientSwitch client={client} />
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
        {section.pages.length > 1 && (
          <Tabs value={page.path} variant="scrollable" allowScrollButtonsMobile aria-label={section.title} sx={{ mt: 2 }}>
            {section.pages.map((p) => <Tab key={p.path} value={p.path} label={p.title} component={RouterLink} href={p.path} />)}
          </Tabs>
        )}
      </DashboardContent>
      <Box key={id} sx={{ display: 'flex', flex: '1 1 auto', flexDirection: 'column', '--layout-dashboard-content-pt': '24px', pb: { xs: 'calc(56px + env(safe-area-inset-bottom))', lg: 0 } }}>{children}</Box>
      <MobileSections sections={sections} open={section} />
    </ProgressProvider>
  );
}

/** El nombre abre la lista de clientes: se salta a otro sin salir de la pantalla */
function ClientSwitch({ client }: { client: Client }) {
  const { state } = useCoach();
  const pathname = usePathname();
  const menu = usePopover();
  const screen = pathname.slice(paths.client(client.id).root.length);
  if (state.clients.length < 2) return <Typography variant="h5" component="p">{client.name}</Typography>;
  return (
    <>
      <ButtonBase onClick={menu.onOpen} aria-haspopup="menu" aria-label={`${client.name}. Cambiar de cliente`} sx={{ gap: 0.5, borderRadius: 1, typography: 'h5', textAlign: 'left', overflowWrap: 'anywhere' }}>
        {client.name}
        <Iconify icon="eva:arrow-ios-downward-fill" />
      </ButtonBase>
      <Menu open={menu.open} anchorEl={menu.anchorEl} onClose={menu.onClose} slotProps={{ paper: { sx: { maxHeight: 400, minWidth: 220 } } }}>
        {state.clients.map((c) => (
          <MenuItem key={c.id} selected={c.id === client.id} component={RouterLink} href={`${paths.client(c.id).root}${isTracked(c) ? screen : ''}`} onClick={menu.onClose}>{c.name}</MenuItem>
        ))}
      </Menu>
    </>
  );
}

/** En el móvil no está el menú lateral: las secciones van siempre a la vista, abajo */
function MobileSections({ sections, open }: { sections: ClientSection[]; open: ClientSection }) {
  return (
    <Paper component="nav" aria-label="Secciones del cliente" square elevation={8} sx={{ left: 0, right: 0, bottom: 0, zIndex: 'appBar', position: 'fixed', display: { lg: 'none' }, pb: 'env(safe-area-inset-bottom)' }}>
      <BottomNavigation showLabels value={open.title}>
        {sections.map((s) => (
          <BottomNavigationAction
            key={s.title}
            value={s.title}
            label={s.title}
            component={RouterLink}
            href={s.pages[0].path}
            aria-current={s.title === open.title ? 'page' : undefined}
            icon={<SvgColor src={`${CONFIG.assetsDir}/assets/icons/navbar/${s.icon}.svg`} />}
            sx={[{ px: 0.5, minWidth: 0, '&.Mui-selected': { color: 'primary.dark' } }, (theme) => theme.applyStyles('dark', { '&.Mui-selected': { color: 'primary.light' } })]}
          />
        ))}
      </BottomNavigation>
    </Paper>
  );
}
