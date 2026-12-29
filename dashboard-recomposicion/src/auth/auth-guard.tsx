'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { paths } from 'src/routes/paths';

import { PRO_ROLES } from 'src/lib/roles';

import { SplashScreen } from 'src/components/loading-screen';

import { useSession } from './session';

/** El panel es de los profesionales: sin perfil, o como cliente, se va a la bienvenida */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const router = useRouter();
  const allowed = !!user?.role && PRO_ROLES.includes(user.role);

  useEffect(() => {
    if (user === undefined || allowed) return;
    router.replace(user ? paths.welcome : paths.login);
  }, [user, allowed, router]);

  return allowed ? <>{children}</> : <SplashScreen />;
}
