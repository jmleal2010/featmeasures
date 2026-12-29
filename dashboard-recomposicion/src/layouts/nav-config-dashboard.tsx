'use client';

import type { NavSectionProps } from 'src/components/nav-section';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';

import { paths } from 'src/routes/paths';

import { canSee } from 'src/lib/roles';
import { CONFIG } from 'src/global-config';
import { useCoach } from 'src/store/coach-context';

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
    subheader: 'Mi negocio',
    items: [
      { title: 'Panel', path: paths.dashboard.root, icon: ICONS.dashboard },
      { title: 'Clientes', path: paths.dashboard.clients, icon: ICONS.user, deepMatch: true },
      { title: 'Avisos', path: paths.dashboard.reviews, icon: ICONS.mail },
      { title: 'Calendario', path: paths.dashboard.calendar, icon: ICONS.calendar },
      { title: 'Facturación', path: paths.dashboard.billing, icon: ICONS.invoice },
    ],
  },
  {
    subheader: 'Servicios',
    items: [
      { title: 'Planes', path: paths.dashboard.plans, icon: ICONS.course },
      { title: 'Rutinas', path: paths.dashboard.routines, icon: ICONS.job },
      { title: 'Bloques', path: paths.dashboard.blocks, icon: ICONS.kanban },
      { title: 'Alimentos', path: paths.dashboard.foods, icon: ICONS.ecommerce },
      { title: 'Suscripciones', path: paths.dashboard.subscriptions, icon: ICONS.label },
    ],
  },
  {
    subheader: 'Datos',
    items: [{ title: 'Archivos y copia', path: paths.dashboard.files, icon: ICONS.folder }],
  },
];

/** Dentro de un cliente se añade su menú, con todo lo que se puede organizar para él. */
export function useNavData(): NavSectionProps['data'] {
  const { state } = useCoach();
  const id = usePathname().match(/^\/dashboard\/clientes\/([^/]+)/)?.[1];
  const client = state.clients.find((c) => c.id === id);
  const clientId = client?.id;
  const name = client?.name;
  const tracked = !!client?.state;
  const { role } = useAccess();

  return useMemo(() => {
    // Solo lo que usa su perfil
    const visible = navData.map((group) => ({ ...group, items: group.items.filter((item) => canSee(role, item.path)) }));
    if (!clientId || !name) return visible;
    const links = paths.client(clientId);
    const [business, ...others] = visible;
    return [
      { ...business, items: business.items.map((item) => ({ ...item, deepMatch: false })) },
      {
        subheader: name,
        items: [
          { title: 'Resumen', path: links.root, icon: ICONS.analytics },
          { title: 'Progreso', path: links.progress, icon: ICONS.banking },
          { title: 'Hábitos', path: links.habits, icon: ICONS.habits },
          { title: 'Insignias', path: links.badges, icon: ICONS.medal },
          { title: 'Menú semanal', path: links.plan, icon: ICONS.menuItem },
          { title: 'Bloques y platos', path: links.blocks, icon: ICONS.kanban },
          { title: 'Alimentos', path: links.foods, icon: ICONS.ecommerce },
          { title: 'Micronutrientes', path: links.micros, icon: ICONS.label },
          { title: 'Rutina', path: links.routine, icon: ICONS.job },
          { title: 'Objetivo y fases', path: links.goal, icon: ICONS.tour },
          { title: 'Historial y fotos', path: links.history, icon: ICONS.blog },
          { title: 'Calculadora', path: links.calculator, icon: ICONS.params },
          { title: 'Archivos y copia', path: links.files, icon: ICONS.file },
          { title: 'Configuración', path: links.settings, icon: ICONS.user },
        ].filter((item) => canSee(role, item.path)).slice(0, tracked ? undefined : 1), // sin sus medidas no hay nada más que enseñar
      },
      ...others,
    ];
  }, [clientId, name, tracked, role]);
}
