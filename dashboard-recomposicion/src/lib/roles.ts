export type Role = 'trainer' | 'nutritionist' | 'both' | 'client';

/** Lo que se elige al crear la cuenta. `icon` es de `public/assets/icons/glass`. */
export const ROLES: Record<Role, { label: string; description: string; icon: string }> = {
  trainer: { label: 'Entrenador', description: 'Rutinas, progresión de pesos y seguimiento de tus clientes.', icon: 'ic-glass-muscle' },
  nutritionist: { label: 'Nutricionista', description: 'Menús, alimentos, micronutrientes y seguimiento de tus clientes.', icon: 'ic-glass-food' },
  both: { label: 'Entrenador y nutricionista', description: 'Todo junto: la comida y el entrenamiento.', icon: 'ic-glass-energy' },
  client: { label: 'Cliente', description: 'Me lleva un entrenador o un nutricionista.', icon: 'ic-glass-users' },
};

export const PRO_ROLES: Role[] = ['trainer', 'nutritionist', 'both'];

/** Qué partes del panel usa cada perfil. Lo demás se oculta, pero no se borra. */
export const accessOf = (role: Role | null) => ({
  food: role === 'nutritionist' || role === 'both',
  training: role === 'trainer' || role === 'both',
});

const FOOD = ['dietas', 'plantillas-menu', 'bloques', 'alimentos', 'plan', 'micronutrientes', 'calculadora'];
const TRAINING = ['rutinas', 'rutina'];

/** Si una pantalla del panel es de este perfil. Las comunes, siempre. */
export function canSee(role: Role | null, path: string) {
  // /dashboard/<sección> o /dashboard/clientes/<id>/<sección>
  const [, section = '', , tab = ''] = path.split('/').filter(Boolean);
  const screen = section === 'clientes' ? tab : section;
  const { food, training } = accessOf(role);
  return (food || !FOOD.includes(screen)) && (training || !TRAINING.includes(screen));
}
