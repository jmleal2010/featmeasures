import { ClientLayout } from 'src/sections/clients/client-layout';

type Props = { children: React.ReactNode; params: Promise<{ id: string }> };

export default async function Layout({ children, params }: Props) {
  const { id } = await params;
  return <ClientLayout id={id}>{children}</ClientLayout>;
}
