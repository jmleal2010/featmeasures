import type { Client, Intake } from 'src/types/coach';

import { withLog } from './coach';

// Cuestionario inicial (formulario de Google): qué pregunta va a cada dato.

type Question = {
  key: string;
  /** Cómo se llama en el panel */
  label: string;
  /** Tal como sale en el formulario */
  title: string;
  /** Texto de ayuda bajo la pregunta: en un PDF hay que separarlo de la respuesta */
  help?: string;
  /** Por si se retoca la redacción. Se compara sin tildes, signos ni mayúsculas. */
  pattern: RegExp;
  options?: string[];
};

export const SECTIONS: { title: string; questions: Question[] }[] = [
  {
    title: 'Datos personales',
    questions: [
      { key: 'name', label: 'Nombre', title: 'Nombre y apellidos', pattern: /^nombre( y apellidos| completo)?$/ },
      { key: 'age', label: 'Edad', title: 'Edad', pattern: /^(edad|cuantos anos tienes)\b/ },
      { key: 'height', label: 'Altura', title: 'Altura (en cm)', pattern: /^(altura|estatura)\b/ },
      { key: 'weight', label: 'Peso en ayunas', title: 'Peso corporal en ayunas (kg)', pattern: /^peso\b/ },
      { key: 'fat', label: 'Grasa corporal, según el cliente', title: '% de grasa corporal, si lo conoce', pattern: /^(porcentaje )?(de )?grasa corporal\b/ },
      {
        key: 'waist',
        label: 'Cintura',
        title: '¿Conoces tu perímetro de cintura? (En cm)',
        help: 'Si sabes medirlo, indica la medida aproximada a la altura del ombligo, con el abdomen relajado y sin meter barriga. Si no lo sabes, puedes dejarlo en blanco.',
        pattern: /\bcintura\b/,
      },
      // El formulario aún no las pregunta: si se añaden, se leen igual
      { key: 'sex', label: 'Sexo', title: 'Sexo', pattern: /^(sexo|genero)\b/, options: ['Hombre', 'Mujer'] },
      { key: 'neck', label: 'Cuello', title: 'Perímetro de cuello (en cm)', pattern: /\bcuello\b/ },
      { key: 'hip', label: 'Cadera', title: 'Perímetro de cadera (en cm)', pattern: /\bcadera\b/ },
      { key: 'email', label: 'Correo', title: 'Correo electrónico', pattern: /^(correo|email|e mail|direccion de correo|nombre de usuario)\b/ },
      { key: 'phone', label: 'Teléfono', title: 'Teléfono', pattern: /^(numero de )?(telefono|movil|whatsapp)\b/ },
    ],
  },
  {
    title: 'Objetivos',
    questions: [
      {
        key: 'goal',
        label: 'Qué quiere conseguir',
        title: '¿Qué te gustaría conseguir físicamente? ¿Qué cambios te gustaría ver en tu cuerpo durante los próximos meses? Si tienes algún plazo en mente, indícalo también.',
        pattern: /^que te gustaria conseguir\b/,
      },
      {
        key: 'secondaryGoals',
        label: 'Objetivos secundarios',
        title: 'Si tienes objetivos secundarios (mejorar fuerza o algún ejercicio, entrenamiento híbrido, calistenia, artes marciales, etc.) indícalos también',
        pattern: /\bobjetivos secundarios\b/,
      },
    ],
  },
  {
    title: 'Actividad diaria y descanso',
    questions: [
      { key: 'schedule', label: 'Horario de sueño', title: '¿A qué hora sueles acostarte y levantarte? ¿Mantienes horarios similares todos los días o cambian según tu trabajo?', pattern: /^a que hora sueles acostarte\b/ },
      { key: 'rest', label: 'Cómo descansa', title: '¿Sueles despertarte descansado o tienes la sensación de dormir, pero no recuperar bien?', pattern: /\bdespertarte descansado\b/ },
      { key: 'sports', label: 'Otros deportes', title: '¿Practicas algún otro deporte o actividad física además del entrenamiento de fuerza? Si es así, indica cuál y cuántas veces por semana', help: 'Por ejemplo: baile, deportes de equipo como basket o fútbol, etc.', pattern: /\botro deporte\b/ },
      { key: 'activity', label: 'Actividad fuera del gimnasio', title: 'Fuera del gimnasio, ¿Cómo es tu actividad diaria?', help: 'Por ejemplo: trabajo sentado o por el contrario muy físico; pasear, desplazamientos en bicicleta, etc.', pattern: /\bactividad diaria\b/ },
      { key: 'days', label: 'Días para entrenar', title: '¿Cuántos días puedes dedicar realmente a entrenar cada semana?', pattern: /^cuantos dias\b.*\bentrenar\b/, options: ['1-2', '3-4', '5 o más'] },
      { key: 'daysOff', label: 'Hora de entrenar y días que no puede', title: '¿A qué hora sueles entrenar? ¿Hay algún día de la semana que no puedas entrenar por trabajo, asuntos personales, etc.?', pattern: /^a que hora sueles entrenar\b/ },
    ],
  },
  {
    title: 'Alimentación actual y hábitos',
    questions: [
      { key: 'meals', label: 'Dificultad para hacer varias comidas', title: '¿Tendrías dificultades para realizar varias comidas a lo largo del día por tus horarios, trabajo o rutina?', pattern: /\bvarias comidas\b/ },
      { key: 'typicalDay', label: 'Qué come en un día normal', title: 'Cuéntame qué sueles comer y beber en un día habitual, desde que te levantas hasta que te acuestas. Si entre semana y fines de semana cambia, indícalo', pattern: /\bcomer y beber\b/ },
      { key: 'likes', label: 'Alimentos que le gustan', title: '¿Hay alimentos que te gusten especialmente y que te gustaría que aparecieran en la dieta si es posible?', pattern: /\balimentos que te gusten\b/ },
      { key: 'dislikes', label: 'Alimentos que no le gustan, alergias e intolerancias', title: '¿Hay alimentos que no te gusten? ¿Tienes alguna alergia/ intolerancia alimentaria?', pattern: /\b(no te gusten|alergia|intolerancia)\b/ },
      { key: 'macros', label: 'Calorías y macros que toma', title: 'Si alguna vez has controlado tu alimentación, ¿sabes aproximadamente cuántas calorías o cuánta proteína, grasa e hidratos consumes al día? Si no lo sabes, déjalo en blanco.', pattern: /\bcuantas calorias\b/ },
      { key: 'supplements', label: 'Suplementos', title: '¿Tomas actualmente algún suplemento? ¿Cuál y en qué cantidad? ¿Hay alguno que prefieras no utilizar?', help: 'Por ejemplo: creatina, cafeína, proteína en polvo o multivitamínicos', pattern: /\bsuplementos?\b/ },
    ],
  },
  {
    title: 'Relación con la comida y contexto personal',
    questions: [
      { key: 'foodRelation', label: 'Relación con la comida o con su cuerpo', title: '¿Has tenido alguna vez dificultades importantes en tu relación con la comida o con tu cuerpo? Si prefieres no responder aquí, podemos hablarlo de forma privada.', help: 'Por ejemplo: episodios de atracones, restricciones alimentarias muy estrictas o preocupación excesiva por el peso y la imagen corporal.', pattern: /\brelacion con la comida\b/ },
    ],
  },
  {
    title: 'Entrenamientos de fuerza previos',
    questions: [
      { key: 'training', label: 'Cómo entrenaba', title: 'Cuéntame cómo has estado entrenando hasta ahora: cuántos días, qué ejercicios sueles hacer, cuántas series y repeticiones, y cómo intentas progresar. Si no conoces algún dato, no pasa nada.', pattern: /\bhas estado entrenando\b/ },
      { key: 'keepExercises', label: 'Ejercicios que quiere mantener', title: '¿Hay ejercicios que te gustaría mantener si es posible?', pattern: /\bejercicios que te gustaria mantener\b/ },
      { key: 'injuries', label: 'Lesiones, dolores o limitaciones', title: '¿Tienes alguna lesión, dolor o molestia actual o pasada que pueda afectar a tu entrenamiento? ¿Te han indicado alguna limitación médica o física?', pattern: /\blesion\b/ },
      { key: 'medical', label: 'Enfermedades y medicación', title: '¿Tienes alguna enfermedad diagnosticada, tomas medicación habitualmente o existe alguna indicación médica que debamos tener en cuenta para adaptar tu entrenamiento o alimentación?', pattern: /\b(enfermedad|medicacion)\b/ },
    ],
  },
  {
    title: 'Tu evolución y situación actual',
    questions: [
      { key: 'evolution', label: 'Últimos 6-12 meses', title: '¿Cómo dirías que ha evolucionado tu físico durante los últimos 6-12 meses?', help: 'Cuéntame si has ganado masa muscular, perdido grasa, mantenido tu físico o si sientes que llevas tiempo sin cambios importantes', pattern: /\bevolucionado tu fisico\b/ },
      { key: 'struggles', label: 'Qué le cuesta más', title: '¿En qué aspectos notas que te cuesta más progresar actualmente?', help: 'Por ejemplo: ganar masa muscular, mejorar determinados grupos musculares, progresar en cargas o repeticiones, perder grasa o incluso mantener la constancia', pattern: /\bte cuesta mas progresar\b/ },
      { key: 'tried', label: 'Qué ha probado', title: '¿Qué has probado hasta ahora para intentar mejorar tu físico o volver a progresar? ¿Qué resultados obtuviste?', help: 'Por ejemplo: cambiar de rutina, modificar tu alimentación, ajustar el entrenamiento o probar otras estrategias', pattern: /^que has probado\b/ },
      { key: 'blockers', label: 'Qué le frena', title: '¿Qué crees que te está frenando actualmente?', help: 'No hace falta que tengas una respuesta clara. Me interesa más conocer tu percepción sobre lo que puede estar dificultando tu progreso', pattern: /\bfrenando\b/ },
    ],
  },
  {
    title: 'Experiencias previas en asesorías',
    questions: [
      { key: 'coached', label: 'Ha tenido entrenador o asesoría', title: '¿Has trabajado anteriormente con algún entrenador o asesoría online?', pattern: /\btrabajado anteriormente\b/, options: ['Sí', 'No'] },
      { key: 'coachedOpinion', label: 'Qué valoró y qué echó en falta', title: '¿Qué aspectos valoraste positivamente de esa experiencia? ¿Qué cosas echaste en falta o cambiarías?', pattern: /\bvaloraste positivamente\b/ },
    ],
  },
  {
    title: 'Material visual y recursos',
    questions: [
      { key: 'gym', label: 'Dónde entrena y con qué material', title: '¿Dónde entrenas habitualmente? Indica el nombre de tu gimnasio o centro deportivo. Si entrenas en casa, cuéntame qué material tienes disponible.', help: 'Si es posible, envíame también algunas fotografías o vídeos al grupo de WhatsApp para que pueda conocer mejor el equipamiento', pattern: /^donde entrenas\b/ },
    ],
  },
];

const QUESTIONS = SECTIONS.flatMap((s) => s.questions);

/** Minúsculas, sin tildes ni signos */
const norm = (text: string) =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const MAX_ANSWER = 5000;
const clean = (text: string) => text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_ANSWER);

/** Con menos preguntas reconocidas, es otro documento */
const MIN_QUESTIONS = 4;

// ----------------------------------------------------------------------
// Tabla de respuestas: una fila por persona

const TITLES = new Map(QUESTIONS.map((q) => [norm(q.title), q.key]));

function keyOf(header: string) {
  const text = norm(header);
  return TITLES.get(text) ?? QUESTIONS.find((q) => q.pattern.test(text))?.key;
}

const pad = (n: string) => n.padStart(2, '0');
function toDate(text: string): string | null {
  const iso = /(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(text);
  if (iso) return `${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`;
  const es = /(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(text);
  if (es) return Number(es[2]) <= 12 ? `${es[3]}-${pad(es[2])}-${pad(es[1])}` : null;
  // Excel guarda las fechas como días desde 1900
  const serial = /^\d{5}(\.\d+)?$/.test(text) ? Number(text) : 0;
  return serial ? new Date((Math.floor(serial) - 25569) * 86400000).toISOString().slice(0, 10) : null;
}

export function readTable(rows: string[][], source: string): Intake[] {
  const [headers, ...people] = rows;
  if (!headers) return [];
  const used = new Set<string>();
  const columns = headers.map((header, i) => {
    let key = keyOf(header);
    // La pregunta de sí o no del formulario no tiene título
    if (!key && /^(pregunta sin titulo.*)?$/.test(norm(header)) && people.some((p) => p[i]) && people.every((p) => /^(si|no)?$/.test(norm(p[i] ?? '')))) key = 'coached';
    if (!key || used.has(key)) return undefined;
    used.add(key);
    return key;
  });
  if (used.size < MIN_QUESTIONS) return [];
  const stamp = headers.findIndex((h) => /^(marca temporal|timestamp|fecha)\b/.test(norm(h)));
  return people
    .map((row): Intake => ({
      source,
      date: stamp < 0 ? null : toDate(row[stamp] ?? ''),
      answers: Object.fromEntries(columns.flatMap((key, i) => (key && clean(row[i] ?? '') ? [[key, clean(row[i])]] : []))),
    }))
    .filter((p) => Object.keys(p.answers).length > 0);
}

export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, '');
  // Excel en español separa con punto y coma. Se mira solo la cabecera, fuera de las comillas.
  const header = input.replace(/"(?:[^"]|"")*"/g, '').split('\n')[0];
  const separator = [',', ';', '\t'].sort((a, b) => header.split(b).length - header.split(a).length)[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    if (row.some((c) => c.trim())) rows.push(row);
    row = [];
    cell = '';
  };
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (input[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = '';
    } else if (char === '\n') endRow();
    else if (char !== '\r') cell += char;
  }
  endRow();
  return rows;
}

/** Solo las respuestas de una persona, para no guardar en su ficha las de las demás */
export function intakeCsv(intake: Intake) {
  const quote = (text: string) => `"${text.replace(/"/g, '""')}"`;
  const answered = QUESTIONS.filter((q) => intake.answers[q.key]);
  const lines = [
    ['Marca temporal', ...answered.map((q) => q.title)],
    [intake.date ?? '', ...answered.map((q) => intake.answers[q.key])],
  ];
  return `\uFEFF${lines.map((line) => line.map(quote).join(',')).join('\r\n')}`;
}

// ----------------------------------------------------------------------
// Texto seguido (PDF, Word): cada respuesta va entre su pregunta y la siguiente

const compact = (text: string) => norm(text).replace(/ /g, '');

const NOISE = /docs\.google\.com\/forms|^\s*\w+:\/\/\S+\s+\d+\s*\/\s*\d+\s*$|^\s*\d+\s*\/\s*\d+\s*$|^\s*\d{1,2}\/\d{1,2}\/\d{2,4},? \d{1,2}:\d{2}/;
const ENDINGS = ['Este contenido no ha sido creado ni aprobado por Google.', 'Este formulario se creó en'];

export function readText(text: string, source: string): Intake | null {
  const body = text.split('\n').filter((line) => !NOISE.test(line)).join('\n');
  // Letras y números seguidos, y dónde estaba cada uno: da igual por dónde se partan las líneas
  let letters = '';
  const at: number[] = [];
  Array.from(body.matchAll(/[\p{L}\p{N}]/gu)).forEach((m) => {
    Array.from(compact(m[0])).forEach((c) => {
      letters += c;
      at.push(m.index);
    });
  });
  const gap = (i: number) => body.slice(i ? at[i - 1] + 1 : 0, at[i] ?? body.length);

  /** Una pregunta empieza y acaba línea: así «Edad» no se confunde con parte de una respuesta */
  const locate = (title: string, from: number) => {
    const target = compact(title);
    for (let i = letters.indexOf(target, from); i >= 0; i = letters.indexOf(target, i + 1)) {
      const end = i + target.length;
      if ((i === 0 || gap(i).includes('\n')) && (end === letters.length || /[\n*]/.test(gap(end)))) return { start: i, end };
    }
    return null;
  };

  const marks: { question?: Question; start: number; end: number }[] = [];
  SECTIONS.forEach((section) => {
    const heading = locate(section.title, 0);
    if (heading) marks.push(heading);
    section.questions.forEach((question) => {
      const found = locate(question.title, 0);
      if (found) marks.push({ question, ...found });
    });
  });
  ENDINGS.forEach((ending) => {
    const i = letters.indexOf(compact(ending));
    if (i >= 0) marks.push({ start: i, end: i });
  });
  marks.sort((a, b) => a.start - b.start);
  if (marks.filter((m) => m.question).length < MIN_QUESTIONS) return null;

  const answers: Record<string, string> = {};
  marks.forEach(({ question, end }, i) => {
    if (!question) return;
    let from = end;
    const to = marks[i + 1]?.start ?? letters.length;
    const help = question.help ? compact(question.help) : '';
    if (help && letters.startsWith(help, from)) from += help.length;
    if (from >= to) return;
    // Desde el primer carácter de la respuesta, con su signo (¿, -, +…) pero sin el asterisco de obligatoria
    const lead = /[^\s*.?:)]*$/.exec(gap(from))?.[0] ?? '';
    // Hasta el principio de la línea de la siguiente pregunta, sin su «¿»
    const until = to < letters.length ? body.lastIndexOf('\n', at[to]) : body.length;
    const answer = clean(body.slice(at[from] - lead.length, until));
    if (!answer || compact(answer) === 'turespuesta') return;
    if (question.options) {
      // En papel salen todas las opciones: si no se distingue la marcada, se queda sin responder
      const lines = answer.split('\n').map(compact);
      const present = question.options.filter((o) => lines.includes(compact(o)));
      if (present.length === 1) answers[question.key] = present[0];
    } else answers[question.key] = answer;
  });
  return Object.keys(answers).length ? { source, date: null, answers } : null;
}

// ----------------------------------------------------------------------
// De las respuestas a los datos del cliente

/** Un solo número y dentro de lo posible. «95-97» no vale: que lo decida el entrenador. */
function toNumber(answer: string | undefined, min: number, max: number) {
  const numbers = (answer ?? '').replace(/(\d)\s*[.,'’]\s*(\d)/g, '$1.$2').match(/\d+(\.\d+)?/g);
  const value = numbers?.length === 1 ? Math.round(Number(numbers[0]) * 10) / 10 : NaN;
  return value >= min && value <= max ? value : null;
}

/** Admite 178, 1,78 m y 1 m 78 */
function toHeight(answer = '') {
  const metres = /^\D*([12])\s*(?:m|metros?|[.,'’])\s*(\d{2})(?!\d)\D*$/i.exec(answer);
  return toNumber(metres ? `${metres[1]}${metres[2]}` : answer, 130, 220);
}

const DAYS: Record<string, string[]> = { '1-2': ['0', '3'], '3-4': ['0', '1', '3', '4'], '5 o más': ['0', '1', '2', '3', '4'] };

/** Los datos de partida que se pueden sacar con seguridad. Lo dudoso queda en `null`. */
export function startFrom({ answers }: Intake) {
  const sex = norm(answers.sex ?? '');
  const age = toNumber(answers.age, 18, 90);
  return {
    name: (answers.name ?? '').replace(/\s+/g, ' ').slice(0, 80),
    email: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(answers.email ?? '') ? answers.email : '',
    phone: (answers.phone ?? '').slice(0, 30),
    goal: (answers.goal ?? '').length > 300 ? `${answers.goal.slice(0, 299)}…` : (answers.goal ?? ''),
    sex: /^(hombre|masculino|varon)$/.test(sex) ? ('h' as const) : /^(mujer|femenino)$/.test(sex) ? ('m' as const) : null,
    age: age === null ? null : Math.floor(age),
    height: toHeight(answers.height),
    weight: toNumber(answers.weight, 40, 250),
    waist: toNumber(answers.waist, 50, 200),
    neck: toNumber(answers.neck, 25, 70),
    hip: toNumber(answers.hip, 60, 200),
    days: DAYS[Object.keys(DAYS).find((d) => norm(d) === norm(answers.days ?? '')) ?? ''] ?? null,
  };
}

/** Lo que habrá que pedirle para la estimación inicial */
export function missingData(intake: Intake) {
  const data = startFrom(intake);
  const labels = { sex: 'sexo', age: 'edad', height: 'altura', weight: 'peso', waist: 'cintura', neck: 'cuello', hip: 'cadera' };
  return (Object.keys(labels) as (keyof typeof labels)[]).filter((k) => data[k] === null && (k !== 'hip' || data.sex === 'm')).map((k) => labels[k]);
}

/** Guarda el cuestionario y rellena solo lo que estaba vacío */
export function applyIntake(client: Client, intake: Intake): Client {
  if (client.intake) return client;
  const { email, phone, goal } = startFrom(intake);
  return withLog({ ...client, intake, email: client.email || email, phone: client.phone || phone, goal: client.goal || goal }, 'Cuestionario inicial cargado');
}

export const sameName = (a: string, b: string) => {
  const [short, long] = [norm(a).split(' '), norm(b).split(' ')].sort((x, y) => x.length - y.length);
  return !!short[0] && short.every((word) => long.includes(word));
};
