'use client';

import { usePathname } from 'next/navigation';

import Button from '@mui/material/Button';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { canSee } from 'src/lib/roles';
import { DashboardContent } from 'src/layouts/dashboard';

import { EmptyContent } from 'src/components/empty-content';

import { useAccess } from './session';

/** Para quien llega con un enlace a una pantalla que no es de su perfil */
export function ProfileGate({ children }: { children: React.ReactNode }) {
  const { role } = useAccess();
  if (canSee(role, usePathname())) return <>{children}</>;
  return (
    <DashboardContent maxWidth="xl">
      <EmptyContent
        filled
        title="Esta pantalla no es de tu perfil"
        description="Si también trabajas esta parte, cambia tu perfil. Lo que hubiera guardado sigue ahí."
        action={<Button variant="contained" component={RouterLink} href={paths.welcome} sx={{ mt: 3 }}>Cambiar perfil</Button>}
        sx={{ py: 10 }}
      />
    </DashboardContent>
  );
}
