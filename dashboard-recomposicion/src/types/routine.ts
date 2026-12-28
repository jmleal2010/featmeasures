import type { Phase } from './progress';

/** `reps` es texto: admite «8-12», «30 s» o «al fallo». */
export type Exercise = {
  id: string;
  name: string;
  muscle: string;
  sets: number;
  reps: string;
  /** Descanso entre series, en segundos */
  rest?: number;
  notes?: string;
};

export type RoutineSession = { id: string; name: string; exercises: Exercise[] };

/**
 * Plantilla global o rutina de un cliente: tienen la misma forma.
 * Las sesiones van en orden y sin día fijo: cada cliente las reparte en sus días de entreno.
 */
export type Routine = {
  id: string;
  name: string;
  description: string;
  /** Nulo: sirve para cualquier fase */
  phase: Phase | null;
  sessions: RoutineSession[];
  /** Solo en rutinas de cliente: plantilla de la que se copió. Es informativo, no las une. */
  source?: { id: string; name: string };
};
