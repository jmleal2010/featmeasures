import type { Metadata } from 'next';

import { MenuTemplateView } from 'src/sections/menu-templates/menu-view';

export const metadata: Metadata = { title: 'Plantilla de menú | FitMeasures' };

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <MenuTemplateView id={id} />;
}
