import { DashboardLayout } from 'src/layouts/dashboard';
import { CoachProvider } from 'src/store/coach-context';

import { BadgeWatcher } from 'src/sections/badges/badge-watcher';
import { BackupNotices } from 'src/sections/files/backup-notices';
import { ReviewWatcher } from 'src/sections/reviews/review-watcher';
import { ReviewProvider } from 'src/sections/reviews/review-dialog';
import { ClientPanelProvider } from 'src/sections/clients/client-panel';
import { ClientStatusProvider } from 'src/sections/clients/status-provider';

import { AuthGuard } from 'src/auth/auth-guard';
import { ProfileGate } from 'src/auth/profile-gate';

type Props = { children: React.ReactNode };

export default function Layout({ children }: Props) {
  return (
    <AuthGuard>
      <CoachProvider>
        <BadgeWatcher />
        <ReviewProvider>
          <ReviewWatcher />
          <ClientStatusProvider>
            <ClientPanelProvider>
              <DashboardLayout><BackupNotices /><ProfileGate>{children}</ProfileGate></DashboardLayout>
            </ClientPanelProvider>
          </ClientStatusProvider>
        </ReviewProvider>
      </CoachProvider>
    </AuthGuard>
  );
}
