import type { Routine } from './routine';
import type { AppState } from './progress';
import type { PaletteColorKey } from 'src/theme/core';
import type { Food, Avoid, MenuTemplate, BlockTemplate } from './plan';

/** 0 = pago único; el resto, cada cuántos meses se renueva. Los cobros siguientes no se anotan solos. */
export type Recurrence = 0 | 1 | 3 | 6 | 12;

/** Pack que se vende. Su color identifica en todo el panel a quien lo tiene. */
export type Plan = {
  id: string;
  name: string;
  description: string;
  features: string[];
  price: number;
  recurrence: Recurrence;
  weeks: number;
  color: PaletteColorKey;
};

/** Suscripción: el plan contratado, con las condiciones del día en que se contrató. */
export type Subscription = Pick<Plan, 'name' | 'price' | 'recurrence' | 'weeks'> & { planId: string; start: string };

/** Un archivo del cliente. Su contenido está en `fileStore`; como mucho uno es la ficha. */
export type ClientFile = { id: string; name: string; size: number; date: string; kind: 'ficha' | 'other' };

export type ClientPhoto = { id: string; date: string; pose: 'front' | 'side' | 'back' | 'other'; note: string };

/**
 * Pendiente: interesado que aún no ha empezado. Las cuentas suman los cobros de todos; los avisos y los próximos cobros, solo los de activos.
 */
export type ClientStatus = 'pending' | 'active' | 'paused';

/** Lo que le interesa a un cliente pendiente. `month` es el mes en que empezaría, `AAAA-MM`. */
export type Interest = { planId: string | null; month: string };

/** Cuestionario inicial ya leído. `answers` va por la clave de cada pregunta (`src/lib/intake`). */
export type Intake = { date: string | null; source: string; answers: Record<string, string> };

export type LogEntry = { date: string; text: string; measurement?: string };

export type Client = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** Foto de perfil, ya reducida (JPEG en base64). Sin valor: su inicial. */
  avatar?: string;
  createdAt: string;
  status: ClientStatus;
  interest: Interest | null;
  goal: string;
  notes: string;
  plan: Subscription | null;
  photos: ClientPhoto[];
  files: ClientFile[];
  intake?: Intake;
  /** Alergias y alimentos que evita. Sin valor: no se ha apuntado nada. */
  avoid?: Avoid;
  log: LogEntry[];
  /** Un pendiente puede no tenerlo: sus medidas se piden al activarlo */
  state: AppState | null;
};

/** Cliente con sus datos de partida, imprescindibles para todo lo que se calcula */
export type TrackedClient = Client & { state: AppState };

export type Payment = {
  id: string;
  clientId: string;
  planId?: string;
  concept: string;
  amount: number;
  date: string;
  paidAt: string | null;
};

export type EventType = 'review' | 'measurement' | 'training' | 'call' | 'other';

export type CoachEvent = {
  id: string;
  title: string;
  clientId: string | null;
  type: EventType;
  allDay: boolean;
  start: string; // hora local, sin zona
  end?: string;
  notes: string;
};

/** Aviso de una medición. Se queda guardado aunque ya se haya revisado. */
export type Notice = {
  id: string;
  clientId: string;
  /** Fecha de la medición */
  date: string;
  kind: 'fix' | 'away' | 'goal' | 'over' | 'approve';
  title: string;
  text: string;
  reviewed?: boolean;
};

/** Marca del profesional en el PDF del cliente. `logo`: PNG o JPG ya reducido, en base64. */
export type Brand = { name?: string; logo?: string; color?: string };

export type CoachState = {
  version: 2;
  clients: Client[];
  plans: Plan[];
  payments: Payment[];
  events: CoachEvent[];
  /** Plantillas de rutina: se copian a los clientes, nunca se comparten */
  routines: Routine[];
  /** Alimentos y bloques generales: también se copian */
  foods: Record<string, Food>;
  blocks: BlockTemplate[];
  /** Plantillas de menú semanal (`src/lib/menus`) */
  menus?: MenuTemplate[];
  /** Preparar los cambios de cantidades tras cada medición. Siempre los aprueba el profesional. */
  autoMenu: boolean;
  /** Del más reciente al más antiguo (`src/lib/notices`) */
  notices: Notice[];
  brand?: Brand;
};
