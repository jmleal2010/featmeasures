import type { Metadata } from 'next';

import { WelcomeView } from 'src/sections/auth/welcome-view';

export const metadata: Metadata = { title: 'Tu perfil | FitMeasures' };

export default function Page() {
  return <WelcomeView />;
}
