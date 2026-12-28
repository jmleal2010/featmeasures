import { DashboardLayout } from 'src/layouts/dashboard';
import { ProgressProvider } from 'src/store/progress-context';

type Props = { children: React.ReactNode };

export default function Layout({ children }: Props) {
  return (
    <ProgressProvider>
      <DashboardLayout>{children}</DashboardLayout>
    </ProgressProvider>
  );
}
