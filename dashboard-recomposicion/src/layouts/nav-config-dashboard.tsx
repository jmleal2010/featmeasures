'use client';

import type { SearchItem } from './components/searchbar/utils';
import type { NavSectionProps } from 'src/components/nav-section';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';

import { paths } from 'src/routes/paths';

import { canSee } from 'src/lib/roles';
import { CONFIG } from 'src/global-config';
import { useCoach } from 'src/store/coach-context';
import { openSection, clientSections } from 'src/lib/client-sections';

import { Iconify } from 'src/components/iconify';
import { SvgColor } from 'src/components/svg-color';

import { useAccess } from 'src/auth/session';

// ----------------------------------------------------------------------

const icon = (name: string) => (
  <SvgColor src={`${CONFIG.assetsDir}/assets/icons/navbar/${name}.svg`} />
);

const ICONS = {
  job: icon('ic-job'),
  blog: icon('ic-blog'),
  chat: icon('ic-chat'),
  mail: icon('ic-mail'),
  user: icon('ic-user'),
  file: icon('ic-file'),
  lock: icon('ic-lock'),
  tour: icon('ic-tour'),
  order: icon('ic-order'),
  medal: icon('ic-medal'),
  habits: icon('ic-habits'),
  label: icon('ic-label'),
  blank: icon('ic-blank'),
  kanban: icon('ic-kanban'),
  folder: icon('ic-folder'),
  course: icon('ic-course'),
  params: icon('ic-params'),
  banking: icon('ic-banking'),
  booking: icon('ic-booking'),
  invoice: icon('ic-invoice'),
  product: icon('ic-product'),
  calendar: icon('ic-calendar'),
  disabled: icon('ic-disabled'),
  external: icon('ic-external'),
  subpaths: icon('ic-subpaths'),
  menuItem: icon('ic-menu-item'),
  ecommerce: icon('ic-ecommerce'),
  analytics: icon('ic-analytics'),
  dashboard: icon('ic-dashboard'),
};

// ----------------------------------------------------------------------

const navData: NavSectionProps['data'] = [
  {
    subheader: 'Día a día',
    items: [
      { title: 'Panel', path: paths.dashboard.root, icon: ICONS.dashboard },
      { title: 'Clientes', path: paths.dashboard.clients, icon: ICONS.user, deepMatch: true },
      { title: 'Dietas', path: paths.dashboard.diets, icon: ICONS.menuItem },
      { title: 'Calendario', path: paths.dashboard.calendar, icon: ICONS.calendar },
      { title: 'Avisos', path: paths.dashboard.reviews, icon: ICONS.mail },
    ],
  },
  {
    subheader: 'Biblioteca',
    items: [
      { title: 'Rutinas', path: paths.dashboard.routines, icon: ICONS.job },
      { title: 'Comidas', path: paths.dashboard.blocks, icon: ICONS.kanban },
      { title: 'Alimentos', path: paths.dashboard.foods, icon: ICONS.ecommerce },
      { title: 'Plantillas de menú', path: paths.dashboard.menus, icon: ICONS.blog, deepMatch: true },
    ],
  },
  {
    subheader: 'Negocio',
    items: [
      { title: 'Facturación', path: paths.dashboard.billing, icon: ICONS.invoice },
      { title: 'Archivos y copia', path: paths.dashboard.files, icon: ICONS.folder },
    ],
  },
];

/** Son pestañas de Facturación: no salen en el menú, pero el buscador las encuentra */
const BILLING_PAGES = [
  { title: 'Tarifas', path: paths.dashboard.plans, group: 'Negocio' },
  { title: 'Suscripciones', path: paths.dashboard.subscriptions, group: 'Negocio' },
];

/** El menú lateral: el general o, dentro de un cliente, solo sus secciones. */
export function useNavData(): NavSectionProps['data'] {
  const { state } = useCoach();
  const pathname = usePathname();
  const id = pathname.match(/^\/dashboard\/clientes\/([^/]+)/)?.[1];
  const client = state.clients.find((c) => c.id === id);
  const clientId = client?.id;
  const name = client?.name;
  const tracked = !!client?.state;
  const { role } = useAccess();

  return useMemo(() => {
    if (!clientId || !name) return navData.map((group) => ({ ...group, items: group.items.filter((item) => canSee(role, item.path)).map((item) => (item.path === paths.dashboard.billing && BILLING_PAGES.some((p) => pathname.startsWith(p.path)) ? { ...item, active: true } : item)) })); // solo lo que usa su perfil
    const sections = clientSections(clientId, role);
    const { section } = openSection(sections, clientId, pathname);
    return [
      { items: [{ title: 'Clientes', path: paths.dashboard.clients, deepMatch: false, icon: <Iconify icon="eva:arrow-ios-back-fill" /> }] },
      {
        subheader: name,
        items: sections
          .slice(0, tracked ? undefined : 1) // sin sus medidas no hay nada más que enseñar
          .map((s) => ({ title: s.title, path: s.pages[0].path, icon: icon(s.icon), active: s.title === section.title })),
      },
    ];
  }, [clientId, name, tracked, role, pathname]);
}

/** Lo que encuentra el buscador: el menú general y las pantallas de cada cliente. */
export function useSearchItems(): SearchItem[] {
  const { state } = useCoach();
  const { role } = useAccess();
  return useMemo(
    () => [
      ...navData.flatMap(({ subheader = '', items }) => items.filter((item) => canSee(role, item.path)).map(({ title, path }) => ({ title, path, group: subheader }))),
      ...BILLING_PAGES,
      ...state.clients.flatMap((c) =>
        clientSections(c.id, role)
          .slice(0, c.state ? undefined : 1)
          .flatMap((s, i) => s.pages.map((p) => ({ title: i ? `${c.name} · ${p.title}` : c.name, path: p.path, group: i ? s.title : 'Cliente', onlyIfSearched: i > 0 })))
      ),
    ],
    [state.clients, role]
  );
}
