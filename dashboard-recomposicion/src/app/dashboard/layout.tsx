import { DashboardLayout } from 'src/layouts/dashboard';
import { CoachProvider } from 'src/store/coach-context';

import { BadgeWatcher } from 'src/sections/badges/badge-watcher';
import { ClientPanelProvider } from 'src/sections/clients/client-panel';
import { ClientStatusProvider } from 'src/sections/clients/status-provider';

import { AuthGuard } from 'src/auth/auth-guard';

type Props = { children: React.ReactNode };

export default function Layout({ children }: Props) {
  return (
    <AuthGuard>
      <CoachProvider>
        <BadgeWatcher />
        <ClientStatusProvider>
          <ClientPanelProvider>
            <DashboardLayout>{children}</DashboardLayout>
          </ClientPanelProvider>
        </ClientStatusProvider>
      </CoachProvider>
    </AuthGuard>
  );
}
