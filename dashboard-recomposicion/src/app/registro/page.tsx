import type { Metadata } from 'next';

import { SignUpView } from 'src/sections/auth/sign-up-view';

export const metadata: Metadata = { title: 'Crear cuenta | FitMeasures' };

export default function Page() {
  return <SignUpView />;
}
