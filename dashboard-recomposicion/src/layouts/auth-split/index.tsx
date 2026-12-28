'use client';

import Box from '@mui/material/Box';

import { Logo } from 'src/components/logo';

import { AuthSplitSection } from './section';
import { AuthSplitContent } from './content';
import { SettingsButton } from '../components/settings-button';
import { MainSection, LayoutSection, HeaderSection } from '../core';

// ----------------------------------------------------------------------

/** AuthSplitLayout de Minimals, sin los proveedores de acceso de la demo. */
export function AuthSplitLayout({ children }: { children: React.ReactNode }) {
  return (
    <LayoutSection
      headerSection={
        <HeaderSection
          disableElevation
          layoutQuery="md"
          slots={{ leftArea: <Logo />, rightArea: <Box sx={{ display: 'flex' }}><SettingsButton /></Box> }}
          slotProps={{ container: { maxWidth: false } }}
          sx={{ position: { md: 'fixed' } }}
        />
      }
      footerSection={null}
      cssVars={{ '--layout-auth-content-width': '420px' }}
    >
      <MainSection sx={(theme) => ({ [theme.breakpoints.up('md')]: { flexDirection: 'row' } })}>
        <AuthSplitSection title="Tus clientes, al día" subtitle="Mediciones, planes, citas y cobros en un solo sitio." />
        <AuthSplitContent>{children}</AuthSplitContent>
      </MainSection>
    </LayoutSection>
  );
}
