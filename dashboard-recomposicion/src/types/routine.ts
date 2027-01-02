import type { Phase } from './progress';

/** `double`: doble progresión; `percent`: % del 1RM estimado; `rir`: repeticiones en reserva. */
export type ProgressionMethod = 'double' | 'linear' | 'percent' | 'rir';

export type Progression = {
  method: ProgressionMethod;
  /** Kilos de cada subida. También es el redondeo del peso calculado. */
  step: number;
  /** % del 1RM con el que trabaja, si el método es `percent` */
  percent: number;
  /** Repeticiones en reserva que se buscan, si el método es `rir` */
  rir: number;
};

export type SetType = 'normal' | 'warmup' | 'drop' | 'restPause' | 'myo' | 'cluster' | 'failure';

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
  /** Ilustración elegida (`src/lib/exercises`). Sin valor: la de su nombre, si la hay. */
  media?: string;
  /** Los seguidos con el mismo valor se hacen sin descanso entre ellos: superserie o circuito */
  superset?: string;
  /** Tipo de cada serie, en orden. Las que falten son normales. */
  setTypes?: SetType[];
  /** Enlace a un vídeo con la técnica */
  video?: string;
  /** Sin valor: progresa como diga el cliente */
  progression?: Progression;
};

/** Una semana del bloque: qué cambia respecto a la rutina */
export type RoutineWeek = {
  /** Lo cerca del fallo que trabaja, o cualquier otra indicación */
  effort: string;
  /** Series de trabajo de más o de menos en cada ejercicio */
  sets?: number;
  /** La mitad de series, y lo registrado no cambia sus próximos pesos */
  deload?: boolean;
};

/** Va por veces a la semana, no en una sesión: se puede hacer también en días de descanso */
export type Cardio = { id: string; name: string; minutes: number; times: number; notes?: string };

export type CardioLog = { id: string; date: string; name: string; minutes: number };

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
  /** Sin valor: todas las semanas iguales */
  weeks?: RoutineWeek[];
  cardio?: Cardio[];
  /** Solo en rutinas de cliente con `weeks`: el día que empezó la primera */
  start?: string;
  /** Solo en rutinas de cliente: plantilla de la que se copió. Es informativo, no las une. */
  source?: { id: string; name: string };
};

// ----------------------------------------------------------------------
// Registro de entrenos

export type LoggedSet = {
  type: SetType;
  /** Sin valor: sin peso añadido */
  weight?: number;
  /** En dropset, rest-pause y myo-reps, las del primer bloque */
  reps: number;
  /** Las que hace después del primer bloque, en total */
  extraReps?: number;
  rir?: number;
};

export type LoggedExercise = {
  exerciseId: string;
  name: string;
  /** Series de trabajo que tocaban ese día */
  planned: number;
  sets: LoggedSet[];
};

export type Workout = {
  id: string;
  date: string;
  routineId: string;
  sessionId: string;
  /** Nombre de la sesión ese día */
  name: string;
  /** Semana de descarga: no cuenta para calcular pesos */
  deload?: boolean;
  exercises: LoggedExercise[];
};

/** Peso puesto a mano. Manda sobre el calculado hasta que se registre el ejercicio. */
export type WeightOverride = { exerciseId: string; name: string; weight: number; date: string };
