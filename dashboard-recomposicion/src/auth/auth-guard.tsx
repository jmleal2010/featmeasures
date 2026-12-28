'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { paths } from 'src/routes/paths';

import { SplashScreen } from 'src/components/loading-screen';

import { useSession } from './session';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace(paths.login);
  }, [user, router]);

  return user ? <>{children}</> : <SplashScreen />;
}
