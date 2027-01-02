import type { Role } from './roles';

import { paths } from 'src/routes/paths';

import { canSee } from './roles.ts';

/**
 * Las secciones de un cliente y las pantallas de cada una. De aquí salen el menú lateral, las pestañas,
 * la barra del móvil y el buscador. `icon` es de `public/assets/icons/navbar`.
 */
export function clientSections(id: string, role: Role | null) {
  const links = paths.client(id);
  const sections = [
    { title: 'Resumen', icon: 'ic-analytics', pages: [{ title: 'Resumen', path: links.root }] },
    {
      title: 'Dieta',
      icon: 'ic-menu-item',
      pages: [
        { title: 'Menú semanal', path: links.plan },
        { title: 'Comidas y platos', path: links.blocks },
        { title: 'Alimentos', path: links.foods },
        { title: 'Micronutrientes', path: links.micros },
        { title: 'Calculadora', path: links.calculator },
      ],
    },
    { title: 'Entreno', icon: 'ic-job', pages: [{ title: 'Rutina', path: links.routine }] },
    {
      title: 'Progreso',
      icon: 'ic-banking',
      pages: [
        { title: 'Mediciones', path: links.progress },
        { title: 'Objetivo y fases', path: links.goal },
        { title: 'Historial y fotos', path: links.history },
        { title: 'Hábitos', path: links.habits },
        { title: 'Insignias', path: links.badges },
      ],
    },
    {
      title: 'Ficha',
      icon: 'ic-user',
      pages: [
        { title: 'Datos personales', path: links.settings },
        { title: 'Archivos y copia', path: links.files },
      ],
    },
  ];
  return sections
    .map((s) => ({ ...s, pages: s.pages.filter((p) => canSee(role, p.path)) }))
    .filter((s) => s.pages.length);
}

export type ClientSection = ReturnType<typeof clientSections>[number];

/** La sección y la pantalla abiertas. El PDF cuelga del menú o, si no lo ve su perfil, de la rutina. */
export function openSection(sections: ClientSection[], id: string, pathname: string) {
  const links = paths.client(id);
  const path = pathname.replace(/\/$/, '');
  const pages = sections.flatMap((section) => section.pages.map((page) => ({ section, page })));
  const find = (wanted: string) => pages.find(({ page }) => page.path === wanted);
  return (path === links.print ? find(links.plan) ?? find(links.routine) : find(path)) ?? pages[0];
}
