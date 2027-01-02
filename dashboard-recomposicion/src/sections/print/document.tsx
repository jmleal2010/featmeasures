'use client';

import type { BoxProps } from '@mui/material/Box';
import type { Brand } from 'src/types/coach';
import type { Macros } from 'src/types/progress';
import type { Block, PlanDay } from 'src/types/plan';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { readableColor } from 'src/lib/brand';
import { nextWeight } from 'src/lib/workouts';
import { useCoach } from 'src/store/coach-context';
import { weekStart, setsInOrder } from 'src/lib/print';
import { fDate, toISO, addDays } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';
import { SET_TYPES, setTypesOf } from 'src/lib/progression';
import { imageOf, mediaOf, supersetTags } from 'src/lib/exercises';
import { GROUPS, adaptedWeek, trainingDaysOf } from 'src/lib/plan';
import { capital, isClear, ALLERGENS, conflictOf, allergensOf } from 'src/lib/food';
import { cycleWeek, restLabel, cycleTexts, cardioLabel, weekRoutine } from 'src/lib/routine';

import { useSession } from 'src/auth/session';

import { Credit } from '../routine/exercise-media';
import { nextLabel } from '../routine/next-weight';

// ----------------------------------------------------------------------
// Lo lee el cliente: nada de notas privadas, cobros ni avisos. Siempre en claro y sin depender del color.

export type DocumentParts = { menu: boolean; shopping: boolean; options: boolean; routine: boolean };
type Meals = PlanDay['meals'];

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const WHOLE = { breakInside: 'avoid' } as const;
const LINE = '1px solid var(--palette-grey-400)';
const joined = (list: string[]) => list.map((text) => text.toLowerCase()).join(', ');
const isTime = (text: string) => /^\d{2}:\d{2}$/.test(text);

export function ClientDocument({ kind, parts, weeks }: { kind: string; parts: DocumentParts; weeks: number[] }) {
  const { client } = useProgress();
  const { brand } = useCoach().state;
  return (
    <Box
      data-color-scheme="light"
      sx={{ color: 'text.primary', colorScheme: 'light', overflowWrap: 'anywhere', ...(brand?.color && { printColorAdjust: 'exact', '& h3': { color: readableColor(brand.color) } }), '& section + section': { mt: 4 }, '@media print': { '& section[data-page] ~ section[data-page]': { mt: 0, breakBefore: 'page' } } }}
    >
      <DocumentHeader title={`${kind} de ${client.name}`} brand={brand} />
      {(parts.menu || parts.shopping || parts.options) && <FoodPages parts={parts} weeks={weeks} />}
      {parts.routine && <RoutinePages />}
    </Box>
  );
}

/** Con la marca del profesional, si la ha puesto (`CoachState.brand`) */
export function DocumentHeader({ title, brand, sx }: { title: string; brand?: Brand; sx?: BoxProps['sx'] }) {
  const { user } = useSession();
  return (
    <Box component="header" sx={[{ pb: 2, mb: 3, borderBottom: '2px solid currentColor' }, !!brand?.color && { borderColor: brand.color }, !!brand?.logo && { gap: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <div>
        <Typography variant="h4" component="h2" sx={brand?.color ? { color: readableColor(brand.color) } : undefined}>{title}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5 }}>Preparado por {brand?.name?.trim() || user?.name} · {fDate(toISO(new Date()))}</Typography>
      </div>
      {brand?.logo && <Box component="img" src={brand.logo} alt={brand.name?.trim() || 'Logo'} sx={{ maxHeight: 64, maxWidth: '40%', flexShrink: 0, objectFit: 'contain' }} />}
    </Box>
  );
}

const Heading = ({ children }: { children: React.ReactNode }) => <Typography variant="h5" component="h3" sx={{ mb: 0.5, breakAfter: 'avoid' }}>{children}</Typography>;
const Hint = ({ children }: { children: React.ReactNode }) => <Typography variant="body2" sx={{ mb: 2, breakAfter: 'avoid', ...WHOLE }}>{children}</Typography>;
const List = ({ sx, ...other }: BoxProps<'ul'>) => (
  <Box component="ul" sx={[{ gap: '2px 24px', display: 'grid', typography: 'body2', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }, ...(Array.isArray(sx) ? sx : [sx])]} {...other} />
);

// ----------------------------------------------------------------------

function FoodPages({ parts, weeks }: { parts: DocumentParts; weeks: number[] }) {
  const { state, target, diet } = useProgress();
  const today = toISO(new Date());
  const list = weeks.map((week) => ({ week, start: weekStart(state.planStart, week, today, diet.weeks.length), days: adaptedWeek(state, target, diet, week) }));
  const meals: Meals = list.flatMap(({ days }) => days.flatMap((d) => d.meals));
  // Un bloque puede llevar otras cantidades según el día: cada versión sale aparte, con su letra en el menú
  const names = new Map<string, string>();
  const nameKey = (id: string, delta: Macros) => JSON.stringify([id, delta]);
  const blocks = diet.blocks.flatMap((source) => {
    const versions = new Map<string, { block: Block; days: Set<number>; keys: string[] }>();
    list.forEach(({ days }) => days.forEach(({ delta, meals: dayMeals }, i) => {
      if (!dayMeals.some((m) => m.block === source.id)) return;
      const block = diet.adaptBlock(source, delta);
      const id = JSON.stringify([block.groups, block.dishes]);
      const version = versions.get(id) ?? { block, days: new Set(), keys: [] };
      version.days.add(i);
      version.keys.push(nameKey(source.id, delta));
      versions.set(id, version);
    }));
    return [...versions.values()].map(({ block, days, keys: dayKeys }, i) => {
      const name = versions.size > 1 ? `${block.name} · ${String.fromCharCode(65 + i)}` : block.name;
      dayKeys.forEach((key) => names.set(key, name));
      return { ...block, name, days: [...days].sort() };
    });
  });
  const keys = [
    ...meals.flatMap((m) => m.items.flatMap((i) => i.foods)),
    ...(parts.options ? blocks.flatMap((b) => [...b.groups.flatMap((g) => g.options.flat()), ...b.dishes.flatMap((d) => d.items)]) : []),
  ].map(([key]) => key);

  return (
    <>
      <Allergies foods={[...new Set(keys)]} />
      {(parts.menu || parts.shopping) && list.map(({ week, start, days }) => (
        <section key={week} data-page>
          <Heading>Semana {week + 1}</Heading>
          <Hint>
            Del {fDate(start)} al {fDate(addDays(start, 6))}. El menú se repite cada {diet.weeks.length === 1 ? 'semana' : `${diet.weeks.length} semanas`}.
            {parts.menu && ' Pesa el arroz, la pasta y la avena en seco; la carne y el pescado, en crudo.'}
          </Hint>
          {parts.menu && days.map((day, i) => (
            <Box key={i} sx={{ mb: 2.5 }}>
              <Typography variant="subtitle1" component="h4" sx={{ breakAfter: 'avoid' }}>
                {DAYS[i]} <Box component="span" sx={{ typography: 'body2' }}>· {day.rest ? 'día de descanso' : 'día de entreno'}</Box>
              </Typography>
              {day.meals.map((meal, j) => {
                const block = diet.blocks.find((b) => b.id === meal.block);
                return (
                  <Box key={j} sx={{ py: 0.75, borderTop: LINE, columnGap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '170px 1fr' }, ...WHOLE }}>
                    <Typography variant="body2" component="div">
                      <strong>{meal.time}</strong>{isTime(meal.time) && block && ` ${block.when}`}
                      {parts.options && <Box sx={{ typography: 'caption' }}>{names.get(nameKey(meal.block, day.delta)) ?? diet.blockName(meal.block)}</Box>}
                    </Typography>
                    <List>{meal.items.map((item, k) => <li key={k}>{diet.itemLabel(item)}</li>)}</List>
                  </Box>
                );
              })}
            </Box>
          ))}
          {parts.shopping && (
            <Box sx={WHOLE}>
              <Typography variant="subtitle1" component="h4" sx={{ mb: 1, breakAfter: 'avoid' }}>Lista de la compra de la semana {week + 1}</Typography>
              <List>
                {diet.shoppingList(days.map((d) => d.meals)).map((item) => (
                  <Box component="li" key={item.key} sx={{ py: 0.25, gap: 1, display: 'flex', borderBottom: LINE }}>
                    <Box component="span" sx={{ mt: 0.5, width: 12, height: 12, flexShrink: 0, border: '1px solid currentColor' }} />
                    <Box component="span" sx={{ flexGrow: 1 }}>{item.name}</Box>
                    <Box component="strong" sx={{ whiteSpace: 'nowrap' }}>{item.amount}</Box>
                  </Box>
                ))}
              </List>
            </Box>
          )}
        </section>
      ))}
      {parts.options && (
        <section data-page>
          <Heading>Opciones para cambiar una comida</Heading>
          <Hint>Busca la comida por su nombre, con su letra si la lleva, y elige en cada grupo lo que más te apetezca. Si una cantidad no coincide con la de tu menú, sigue la del menú.</Hint>
          {blocks.map((block) => (
            <Box key={block.name + block.id} sx={{ mb: 3 }}>
              <Typography variant="subtitle1" component="h4" sx={{ breakAfter: 'avoid' }}>{block.name}: {block.when}</Typography>
              <Typography variant="body2" sx={{ mb: 0.5, breakAfter: 'avoid' }}>{capital(joined(block.days.map((d) => DAYS[d])))}</Typography>
              {block.groups.map((g, i) => (
                <Box key={i} sx={{ py: 0.75, borderTop: LINE, columnGap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '170px 1fr' }, ...WHOLE }}>
                  <Typography variant="body2" component="div"><strong>{GROUPS[g.type].label}</strong>: elige {g.pick}</Typography>
                  <List>{g.options.filter((o) => o.length).map((o, j) => <li key={j}>{o.map(diet.portionLabel).join(' + ')}</li>)}</List>
                </Box>
              ))}
              {!!block.dishes.length && (
                <Box sx={{ pt: 0.75, borderTop: LINE }}>
                  <Typography variant="subtitle2" component="h5" sx={{ breakAfter: 'avoid' }}>Ideas de platos</Typography>
                  {block.dishes.map((dish, i) => (
                    <Typography key={i} variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-line', ...WHOLE }}><strong>{dish.name}{dish.minutes && ` (${dish.minutes} min)`}:</strong> {dish.items.map(diet.portionLabel).join(', ')}.{dish.tip && ` ${dish.tip}`}</Typography>
                  ))}
                </Box>
              )}
            </Box>
          ))}
        </section>
      )}
    </>
  );
}

/** Lo mismo que `AllergyNote`, dicho al cliente. Sin mirar la etiqueta no se da nada por seguro. */
function Allergies({ foods }: { foods: string[] }) {
  const { client, diet } = useProgress();
  const answer = client.intake?.answers.dislikes?.trim();
  const { avoid } = client;
  const noted = avoid && [
    avoid.allergens.length && `alergia o intolerancia a: ${joined(avoid.allergens.map((a) => ALLERGENS[a]))}`,
    avoid.foods.length && `otros alimentos que evitas: ${joined(avoid.foods.map((f) => f.name))}`,
  ].filter(Boolean).join('; ');
  const clear = foods.filter((key) => {
    const conflict = conflictOf(key, diet.foods[key], avoid);
    return conflict && isClear(conflict);
  });
  const rows = foods.map((key) => {
    const { contains, traces, note, checked } = allergensOf(key, diet.foods[key]);
    const text = [
      contains.length && `contiene ${joined(contains.map((a) => ALLERGENS[a]))}`,
      traces.length && `puede tener trazas de ${joined(traces.map((a) => ALLERGENS[a]))}`,
      note,
    ].filter(Boolean).join('; ');
    return { key, name: diet.foods[key].name, text, checked };
  });
  const known = rows.filter((r) => r.text);
  const unchecked = rows.filter((r) => !r.checked);
  return (
    <Box component="section" sx={{ p: 2, border: '1px solid currentColor', borderRadius: 1 }}>
      <Typography variant="subtitle1" component="h3">Alergias e intolerancias</Typography>
      <Typography variant="body2" sx={{ mb: 1 }}>
        {noted && <>Tenemos apuntado: {noted}. </>}
        {answer && <>En tu cuestionario pusiste: «{answer}». </>}
        {noted || answer ? 'Si falta algo o ha cambiado, avisa antes de empezar.' : 'No consta si tienes alguna. Si es así, avisa antes de empezar.'}
      </Typography>
      {!!clear.length && (
        <Typography variant="body2" sx={{ mb: 1 }}><strong>Ojo:</strong> en estas páginas aparecen alimentos que chocan con lo que tienes apuntado: {clear.map((key) => diet.foods[key].name).join(', ')}. No los tomes sin consultarlo antes.</Typography>
      )}
      {!!known.length && <List>{known.map((r) => <li key={r.key}><strong>{capital(r.name)}</strong>: {r.text}.</li>)}</List>}
      {!!unchecked.length && (
        <Typography variant="body2" sx={{ mt: 1 }}><strong>Etiqueta sin comprobar:</strong> {unchecked.map((r) => r.name).join(', ')}. Pueden llevar otros alérgenos: mira el envase.</Typography>
      )}
    </Box>
  );
}

// ----------------------------------------------------------------------

const WARMUP_HINT = 'con poco peso, para preparar el ejercicio';

function RoutinePages() {
  const { state } = useProgress();
  const routine = weekRoutine(state);
  const cycle = cycleTexts(state);
  const days = trainingDaysOf(state);
  const types = [...new Set(routine.sessions.flatMap((s) => s.exercises.flatMap(setTypesOf)))].filter((t) => t !== 'normal');
  const tags = new Map(routine.sessions.flatMap((s) => [...supersetTags(s.exercises)]));
  const drawn = routine.sessions.some((s) => s.exercises.some(mediaOf));
  return (
    <section data-page>
      <Heading>Rutina: {routine.name}</Heading>
      <Hint>El próximo peso es con el que empiezas la siguiente vez. Si está en blanco, apunta el que uses.</Hint>
      {cycle.length > 0 && (
        <Box sx={{ mb: 2.5, ...WHOLE }}>
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            Va en ciclos de {cycle.length} {cycle.length === 1 ? 'semana' : 'semanas'} y ahora toca la {cycleWeek(state, toISO(new Date())) + 1}.{routine.weeks?.length ? ' Las series de las tablas son las de esta semana.' : ''} «En reserva» son las repeticiones que aún podrías hacer al acabar la serie.
          </Typography>
          <List>{cycle.map((text, i) => <li key={i}><strong>Semana {i + 1}:</strong> {text.toLowerCase()}</li>)}</List>
        </Box>
      )}
      {!!types.length && (
        <Box sx={{ mb: 2.5, ...WHOLE }}>
          <Typography variant="subtitle1" component="h4">Tipos de serie</Typography>
          <List>{types.map((t) => <li key={t}><strong>{SET_TYPES[t].label}:</strong> {t === 'warmup' ? WARMUP_HINT : SET_TYPES[t].hint}</li>)}</List>
        </Box>
      )}
      {tags.size > 0 && <Hint>Los ejercicios con la misma letra (A1, A2…) se hacen seguidos, sin descanso. Al acabar la ronda descansas y vuelves a empezar.</Hint>}
      {routine.sessions.map((session, i) => (
        <Box key={session.id} sx={{ mb: 3, ...WHOLE }}>
          <Typography variant="subtitle1" component="h4" sx={{ mb: 0.5, breakAfter: 'avoid' }}>{days[i] === undefined ? 'Sin día fijo' : DAYS[days[i]]}: {session.name}</Typography>
          <Box tabIndex={0} role="region" aria-label={session.name} sx={{ overflowX: 'auto', '@media print': { overflow: 'visible' } }}>
            <Box
              component="table"
              sx={{
                width: 1, minWidth: 620, overflowWrap: 'break-word', typography: 'body2', tableLayout: 'fixed', borderCollapse: 'collapse',
                '& tr': WHOLE,
                '& th, & td': { py: 0.75, pr: 1.5, textAlign: 'left', verticalAlign: 'top', borderBottom: LINE },
                '& th': { whiteSpace: 'nowrap', borderBottom: '1px solid currentColor' },
              }}
            >
              <thead>
                <tr>
                  <th scope="col">Ejercicio</th>
                  <Box component="th" scope="col" sx={{ width: '17%' }}>Series</Box>
                  <Box component="th" scope="col" sx={{ width: '14%' }}>Repeticiones</Box>
                  <Box component="th" scope="col" sx={{ width: '14%' }}>Descanso</Box>
                  <Box component="th" scope="col" sx={{ width: '15%' }}>Próximo peso</Box>
                </tr>
              </thead>
              <tbody>
                {session.exercises.map((e) => {
                  const media = mediaOf(e);
                  const group = tags.get(e.id);
                  return (
                    <tr key={e.id}>
                      <td>
                        <Box sx={{ gap: 1, display: 'flex' }}>
                          {media && ([1, 2] as const).map((pose) => <Box key={pose} component="img" alt="" src={imageOf(media, pose)} sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 0.5, '& + &': { ml: -0.5 } }} />)}
                          <div>
                            <strong>{group && `${group.tag} · `}{e.name}</strong>
                            {e.muscle && <Box sx={{ typography: 'caption' }}>{e.muscle}</Box>}
                            {e.notes && <Box sx={{ typography: 'caption' }}>{e.notes}</Box>}
                            {e.video && <Box component="a" href={e.video} sx={{ typography: 'caption', color: 'inherit' }}>Ver el vídeo de la técnica</Box>}
                          </div>
                        </Box>
                      </td>
                      <td>{e.sets}<Box sx={{ typography: 'caption' }}>{setsInOrder(e)}</Box></td>
                      <td>{e.reps}</td>
                      <td>{group && !group.last ? 'Sin descanso' : e.rest === undefined ? '—' : restLabel(e.rest)}</td>
                      <td><strong>{nextLabel(nextWeight(state, e))}</strong></td>
                    </tr>
                  );
                })}
              </tbody>
            </Box>
          </Box>
        </Box>
      ))}
      {!!routine.cardio?.length && (
        <Box sx={{ mb: 3, ...WHOLE }}>
          <Typography variant="subtitle1" component="h4">Cardio</Typography>
          <List>{routine.cardio.map((c) => <li key={c.id}><strong>{c.name}:</strong> {cardioLabel(c)}</li>)}</List>
        </Box>
      )}
      {drawn && <Credit />}
    </section>
  );
}
