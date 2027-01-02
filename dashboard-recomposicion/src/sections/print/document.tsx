'use client';

import '@fontsource-variable/source-sans-3';

import type { BoxProps } from '@mui/material/Box';
import type { SxProps } from '@mui/material/styles';
import type { Brand } from 'src/types/coach';
import type { Macros } from 'src/types/progress';
import type { Block, PlanDay } from 'src/types/plan';

import Box from '@mui/material/Box';

import { readableColor } from 'src/lib/brand';
import { nextWeight } from 'src/lib/workouts';
import { PHASE_NAMES } from 'src/lib/projection';
import { useCoach } from 'src/store/coach-context';
import { kcal, sumMacros } from 'src/lib/nutrition';
import { useProgress } from 'src/store/progress-context';
import { num, fDate, toISO, addDays } from 'src/lib/format';
import { SET_TYPES, setTypesOf } from 'src/lib/progression';
import { imageOf, mediaOf, supersetTags } from 'src/lib/exercises';
import { GROUPS, adaptedWeek, trainingDaysOf } from 'src/lib/plan';
import { capital, isClear, ALLERGENS, conflictOf, allergensOf } from 'src/lib/food';
import { cycleWeek, restLabel, cycleTexts, cardioLabel, weekRoutine } from 'src/lib/routine';
import { AISLES, aisleOf, mealTitle, weekStart, byAllergen, setsInOrder, labelledAmounts } from 'src/lib/print';

import { useSession } from 'src/auth/session';

import { Credit } from '../routine/exercise-media';
import { nextLabel } from '../routine/next-weight';

// ----------------------------------------------------------------------
// Lo lee el cliente: nada de notas privadas, cobros ni avisos. Siempre en claro y sin depender del color.

export type DocumentParts = { menu: boolean; shopping: boolean; options: boolean; routine: boolean; macros: boolean };
type Meals = PlanDay['meals'];

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const WHOLE = { breakInside: 'avoid' } as const;
const INK = '#1c2226';
const SOFT = '#566068';
const RULE = '#d3d8db';
/** Sin color de marca: un petróleo que impreso en gris sigue siendo casi negro */
export const DEFAULT_COLOR = '#1b4b57';
const joined = (list: string[]) => list.map((text) => text.toLowerCase()).join(', ');
const between = { xs: '1fr', sm: '1fr 1fr' };

/** Una sola letra y pocos tamaños, en puntos: es un papel, no una pantalla. El color lo pone la marca. */
const paper = (color = DEFAULT_COLOR): SxProps => ({
  '--accent': readableColor(color),
  color: INK,
  colorScheme: 'light',
  overflowWrap: 'break-word',
  printColorAdjust: 'exact',
  font: "400 9.2pt/1.27 'Source Sans 3 Variable', 'Helvetica Neue', Arial, sans-serif",
  '& h2, & h3, & h4, & h5, & p, & ul, & table': { m: 0, p: 0, font: 'inherit', listStyle: 'none' },
  '& h2': { fontSize: '23pt', fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.012em', color: 'var(--accent)' },
  '& h3': { fontSize: '14.5pt', fontWeight: 700, lineHeight: 1.15, color: 'var(--accent)', breakAfter: 'avoid' },
  '& h4': { fontSize: '11pt', fontWeight: 700, lineHeight: 1.25, color: 'var(--accent)', breakAfter: 'avoid' },
  '& h5': { fontWeight: 700, breakAfter: 'avoid' },
  '& b, & strong': { fontWeight: 650 },
  '& .MuiTypography-root': { font: 'inherit' },
  '& small': { fontSize: '8.5pt', lineHeight: 1.25, color: SOFT },
  '& table': { width: 1, borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' },
  '& th, & td': { p: '3pt 8pt 3pt 0', textAlign: 'left', verticalAlign: 'top', borderBottom: `0.5pt solid ${RULE}` },
  '& thead th': { fontSize: '8.5pt', fontWeight: 400, color: SOFT, whiteSpace: 'nowrap', borderBottom: '1pt solid var(--accent)' },
});

export function ClientDocument({ kind, parts, weeks }: { kind: string; parts: DocumentParts; weeks: number[] }) {
  const { client } = useProgress();
  const { brand } = useCoach().state;
  return (
    <Box
      data-color-scheme="light"
      sx={[paper(brand?.color) as object, { '& section': { mt: '11pt' }, '@media print': { '& section[data-page] ~ section[data-page]': { mt: 0, breakBefore: 'page' } } }]}
    >
      <DocumentHeader title={`${kind} de ${client.name}`} brand={brand} />
      {(parts.menu || parts.shopping || parts.options) && <FoodPages parts={parts} weeks={weeks} />}
      {parts.routine && <RoutinePages alone={kind === 'Rutina'} />}
    </Box>
  );
}

/** Con la marca del profesional, si la ha puesto (`CoachState.brand`) */
export function DocumentHeader({ title, brand }: { title: string; brand?: Brand }) {
  const { user } = useSession();
  return (
    <Box component="header" sx={[paper(brand?.color) as object, { pb: '9pt', gap: 2, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', borderBottom: '2pt solid var(--accent)' }]}>
      <div>
        <h2>{title}</h2>
        <Box component="p" sx={{ '&&': { mt: '4pt' } }}>Preparado por {brand?.name?.trim() || user?.name} el {fDate(toISO(new Date()))}</Box>
      </div>
      {brand?.logo && <Box component="img" src={brand.logo} alt={brand.name?.trim() || 'Logo'} sx={{ maxHeight: 56, maxWidth: '38%', flexShrink: 0, objectFit: 'contain' }} />}
    </Box>
  );
}

/** «175 g» en negrita y pegado a lo suyo: es lo que se busca al pesar */
function Portions({ text }: { text: string }) {
  return text.split(' + ').map((part, i) => {
    const [, amount, name] = /^([\d.,]+(?: g)?) (.+)$/.exec(part) ?? [null, '', part];
    return <span key={i}>{i > 0 && ' + '}{amount && <><Box component="b" sx={{ whiteSpace: 'nowrap' }}>{amount}</Box>{'\u00a0'}</>}{name}</span>;
  });
}

const Columns = ({ sx, ...other }: BoxProps<'ul'>) => (
  <Box component="ul" sx={[{ '&&': { gap: '2pt 20pt', display: 'grid', gridTemplateColumns: between } }, ...(Array.isArray(sx) ? sx : [sx])]} {...other} />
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
  const foods = [...new Set(keys)];
  const dates = (start: string) => `del ${fDate(start)} al ${fDate(addDays(start, 6))}`;

  return (
    <>
      <AllergyNotice foods={foods} />
      {parts.menu && parts.macros && <Goals rests={[...new Set(list.flatMap(({ days }) => days.map((d) => d.rest)))].sort()} />}
      {parts.menu && list.map(({ week, start, days }) => (
        <section key={week} data-page>
          <Box sx={{ mb: '8pt', gap: '0 10pt', display: 'flex', flexWrap: 'wrap', alignItems: 'baseline' }}>
            <h3>Semana {week + 1}</h3>
            <span>{dates(start)}</span>
          </Box>
          <Box sx={{ gap: '8pt 18pt', display: 'grid', gridTemplateColumns: between }}>
            {days.map((day, i) => (
              <Box key={i} sx={{ minWidth: 0, ...WHOLE }}>
                <Box sx={{ pb: '2pt', mb: '3pt', gap: 1, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', borderBottom: '1pt solid var(--accent)' }}>
                  <h4>{DAYS[i]}</h4>
                  <small>{day.rest ? 'Descanso' : 'Entreno'}{parts.macros && day.meals.length > 0 && `, ${num(kcal(sumMacros(day.meals.map(diet.mealMacros))))} kcal`}</small>
                </Box>
                {day.meals.map((meal, j) => {
                  const title = mealTitle(meal.time, diet.blocks.find((b) => b.id === meal.block)?.when);
                  return (
                    <Box key={j} sx={{ py: '1.5pt', columnGap: '6pt', display: 'grid', gridTemplateColumns: '47pt 1fr', '& > *': { minWidth: 0 } }}>
                      <div>
                        <strong>{title}</strong>
                        {/^\d/.test(meal.time) && <Box component="small" sx={{ display: 'block' }}>{meal.time}</Box>}
                        {parts.options && <Box component="small" sx={{ display: 'block' }}>{names.get(nameKey(meal.block, day.delta)) ?? diet.blockName(meal.block)}</Box>}
                      </div>
                      <div>{meal.items.map((item, k) => <span key={k}>{k > 0 && ', '}<Portions text={diet.itemLabel(item)} /></span>)}</div>
                    </Box>
                  );
                })}
                {!day.meals.length && <p>Sin comidas apuntadas.</p>}
              </Box>
            ))}
            {/* El hueco que dejan siete días en dos columnas */}
            <Box sx={{ minWidth: 0, ...WHOLE }}>
              <Box sx={{ pb: '2pt', mb: '3pt', borderBottom: `1pt solid ${RULE}` }}><h4>Cómo seguirlo</h4></Box>
              <Box component="p" sx={{ '&&': { py: '2pt' } }}>Pesa el arroz, la pasta y la avena en seco; la carne y el pescado, en crudo.</Box>
              <Box component="p" sx={{ '&&': { py: '2pt' } }}>El menú se repite cada {diet.weeks.length === 1 ? 'semana' : `${diet.weeks.length} semanas`}.</Box>
            </Box>
          </Box>
        </section>
      ))}
      {parts.shopping && (
        <section data-page>
          {list.map(({ week, start, days }) => <Shopping key={week} title={`Lista de la compra, semana ${week + 1}`} dates={dates(start)} days={days.map((d) => d.meals)} />)}
        </section>
      )}
      <Allergens foods={foods} />
      {parts.options && (
        <section data-page>
          <h3>Opciones para cambiar una comida</h3>
          <Box component="p" sx={{ '&&': { mt: '3pt', mb: '10pt' } }}>Busca la comida por su nombre, con su letra si la lleva, y elige en cada grupo lo que más te apetezca. Si una cantidad no coincide con la de tu menú, sigue la del menú.</Box>
          {blocks.map((block) => (
            <Box key={block.name + block.id} sx={{ mb: '14pt' }}>
              <Box sx={{ pb: '2pt', gap: 1, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', breakAfter: 'avoid', borderBottom: '1pt solid var(--accent)' }}>
                <h4>{block.name}: {block.when}</h4>
                <small>{capital(joined(block.days.map((d) => DAYS[d])))}</small>
              </Box>
              {block.groups.map((g, i) => (
                <Box key={i} sx={{ py: '4pt', columnGap: '10pt', display: 'grid', borderBottom: `0.5pt solid ${RULE}`, gridTemplateColumns: { xs: '1fr', sm: '78pt 1fr' }, ...WHOLE }}>
                  <div><strong>{GROUPS[g.type].label}</strong><Box component="small" sx={{ display: 'block' }}>Elige {g.pick}</Box></div>
                  <Columns>{g.options.filter((o) => o.length).map((o, j) => <li key={j}><Portions text={o.map(diet.portionLabel).join(' + ')} /></li>)}</Columns>
                </Box>
              ))}
              {!!block.dishes.length && (
                <Box sx={{ pt: '4pt' }}>
                  <h5>Ideas de platos</h5>
                  {block.dishes.map((dish, i) => (
                    <Box key={i} component="p" sx={{ '&&': { mt: '2pt' }, whiteSpace: 'pre-line', ...WHOLE }}><strong>{dish.name}{dish.minutes && ` (${dish.minutes} min)`}:</strong> {dish.items.map(diet.portionLabel).join(', ')}.{dish.tip && ` ${dish.tip}`}</Box>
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

/** El objetivo aprobado. Lo que suma cada día va en su cabecera. */
function Goals({ rests }: { rests: boolean[] }) {
  const { state, target } = useProgress();
  return (
    <Box component="section" sx={WHOLE}>
      <table>
        <thead>
          <tr>
            <th scope="col">Objetivo: {PHASE_NAMES[state.phase].toLowerCase()}</th>
            {['Calorías', 'Proteína', 'Carbohidratos', 'Grasas'].map((name) => <th key={name} scope="col">{name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rests.map((rest) => {
            const goal = rest ? target.rest : target.training;
            return (
              <tr key={String(rest)}>
                <th scope="row"><strong>{rest ? 'Días de descanso' : 'Días de entreno'}</strong></th>
                <td><strong>{num(kcal(goal))} kcal</strong></td>
                {[goal.p, goal.c, goal.f].map((grams, i) => <td key={i}>{num(grams)} g</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </Box>
  );
}

function Shopping({ title, dates, days }: { title: string; dates: string; days: Meals[] }) {
  const { diet } = useProgress();
  const labels = labelledAmounts(days.flat(), diet.foods);
  const items = diet.shoppingList(days).flatMap((item) => {
    const aisle = aisleOf(diet.groupOf(item.key), allergensOf(item.key, diet.foods[item.key]).contains);
    // Cada verdura con su casilla: «Verdura, 4,2 kg» no dice qué comprar
    const names = labels.get(item.key);
    return names ? names.map(([name, amount]) => ({ key: item.key + name, name: capital(name), amount, aisle })) : [{ ...item, aisle }];
  });
  return (
    <Box sx={{ '& + &': { mt: '18pt' }, ...WHOLE }}>
      <Box sx={{ mb: '8pt', gap: '0 10pt', display: 'flex', flexWrap: 'wrap', alignItems: 'baseline' }}>
        <h3>{title}</h3>
        <span>{dates}</span>
      </Box>
      <Box sx={{ columnGap: '20pt', columnCount: { xs: 1, sm: 3 } }}>
        {AISLES.map((aisle) => {
          const own = items.filter((item) => item.aisle === aisle);
          return !!own.length && (
            <Box key={aisle} sx={{ mb: '10pt', ...WHOLE }}>
              <Box sx={{ pb: '2pt', borderBottom: '1pt solid var(--accent)' }}><h4>{aisle}</h4></Box>
              <ul>
                {own.map(({ key, name, amount }) => (
                  <Box component="li" key={key} sx={{ py: '2pt', gap: '5pt', display: 'flex', borderBottom: `0.5pt solid ${RULE}` }}>
                    <Box component="span" sx={{ mt: '2.5pt', width: '7pt', height: '7pt', flexShrink: 0, border: `0.75pt solid ${SOFT}` }} />
                    <Box component="span" sx={{ flexGrow: 1 }}>
                      {name}
                    </Box>
                    <Box component="strong" sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{amount}</Box>
                  </Box>
                ))}
              </ul>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

/** Lo que hay que leer antes de empezar: qué tiene apuntado y si algo del plan choca. El detalle va detrás del menú. */
function AllergyNotice({ foods }: { foods: string[] }) {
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
  return (
    <Box sx={{ mt: '7pt' }}>
      <p>
        <strong>Alergias e intolerancias.</strong>{' '}
        {noted && <>Tenemos apuntado: {noted}. </>}
        {answer && <>En tu cuestionario pusiste: «{answer}». </>}
        {noted || answer ? 'Si falta algo o ha cambiado, avisa antes de empezar.' : 'No consta si tienes alguna. Si es así, avisa antes de empezar.'}
        {' '}El detalle está más adelante.
      </p>
      {!!clear.length && (
        <Box component="p" sx={{ '&&': { mt: '6pt', p: '6pt 8pt' }, border: `1.5pt solid ${INK}` }}><strong>Ojo:</strong> en este plan aparecen alimentos que chocan con lo que tienes apuntado: {clear.map((key) => diet.foods[key].name).join(', ')}. No los tomes sin consultarlo antes.</Box>
      )}
    </Box>
  );
}

/** Lo mismo que `AllergyNote`, dicho al cliente. Sin mirar la etiqueta no se da nada por seguro. */
function Allergens({ foods }: { foods: string[] }) {
  const { diet } = useProgress();
  const rows = foods.map((key) => ({ name: diet.foods[key].name, ...allergensOf(key, diet.foods[key]) }));
  const { contains, traces } = byAllergen(rows);
  const notes = rows.filter((r) => r.note);
  const unchecked = rows.filter((r) => !r.checked);
  if (!foods.length) return null;
  return (
    <Box component="section" sx={WHOLE}>
      <h3>Alérgenos de los alimentos de este plan</h3>
      <Columns sx={{ '&&': { mt: '5pt' } }}>
        {contains.map(({ allergen, names }) => <li key={allergen}><strong>{ALLERGENS[allergen]}:</strong> {names.join(', ')}.</li>)}
        {traces.map(({ allergen, names }) => <li key={allergen}><strong>Puede haber trazas de {ALLERGENS[allergen].toLowerCase()}:</strong> {names.join(', ')}.</li>)}
        {notes.map((r) => <li key={r.name}><strong>{capital(r.name)}:</strong> {r.note}.</li>)}
      </Columns>
      {!!unchecked.length && (
        <Box component="p" sx={{ '&&': { mt: '5pt' } }}>
          {unchecked.length === rows.length
            ? 'No hemos comprobado la etiqueta de ninguno de los alimentos de este plan. Pueden llevar otros alérgenos: mira siempre el envase.'
            : <><strong>Etiqueta sin comprobar:</strong> {unchecked.map((r) => r.name).join(', ')}. Pueden llevar otros alérgenos: mira el envase.</>}
        </Box>
      )}
    </Box>
  );
}

// ----------------------------------------------------------------------

const WARMUP_HINT = 'con poco peso, para preparar el ejercicio';

function RoutinePages({ alone }: { alone: boolean }) {
  const { state } = useProgress();
  const routine = weekRoutine(state);
  const cycle = cycleTexts(state);
  const days = trainingDaysOf(state);
  const types = [...new Set(routine.sessions.flatMap((s) => s.exercises.flatMap(setTypesOf)))].filter((t) => t !== 'normal');
  const tags = new Map(routine.sessions.flatMap((s) => [...supersetTags(s.exercises)]));
  const drawn = routine.sessions.some((s) => s.exercises.some(mediaOf));
  return (
    <section data-page>
      <h3>{!alone && 'Rutina: '}{routine.name}</h3>
      <Box component="p" sx={{ '&&': { mt: '3pt', mb: '8pt' } }}>
        Empieza con el próximo peso, si ya lo tienes, y apunta en la última columna el que uses.
        {tags.size > 0 && ' Los ejercicios con la misma letra (A1, A2…) se hacen seguidos, sin descanso; al acabar la ronda descansas y vuelves a empezar.'}
      </Box>
      {cycle.length > 0 && (
        <Box sx={{ mb: '10pt', ...WHOLE }}>
          <p>
            Va en ciclos de {cycle.length} {cycle.length === 1 ? 'semana' : 'semanas'} y ahora toca la {cycleWeek(state, toISO(new Date())) + 1}.{routine.weeks?.length ? ' Las series de las tablas son las de esta semana.' : ''} «En reserva» son las repeticiones que aún podrías hacer al acabar la serie.
          </p>
          <Columns sx={{ '&&': { mt: '3pt', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } } }}>{cycle.map((text, i) => <li key={i}><strong>Semana {i + 1}:</strong> {text.toLowerCase()}</li>)}</Columns>
        </Box>
      )}
      {!!types.length && (
        <Box sx={{ mb: '10pt', ...WHOLE }}>
          <h5>Tipos de serie</h5>
          <Columns>{types.map((t) => <li key={t}><strong>{SET_TYPES[t].label}:</strong> {t === 'warmup' ? WARMUP_HINT : SET_TYPES[t].hint}</li>)}</Columns>
        </Box>
      )}
      {routine.sessions.map((session, i) => (
        <Box key={session.id} sx={{ mb: '10pt', ...WHOLE }}>
          <h4>{days[i] === undefined ? 'Sin día fijo' : DAYS[days[i]]}: {session.name}</h4>
          <Box tabIndex={0} role="region" aria-label={session.name} sx={{ overflowX: 'auto', '@media print': { overflow: 'visible' } }}>
            <Box component="table" sx={{ minWidth: 600, tableLayout: 'fixed', '& tr': WHOLE, '&& td': { verticalAlign: 'middle' } }}>
              <thead>
                <tr>
                  <th scope="col">Ejercicio</th>
                  <Box component="th" scope="col" sx={{ width: types.length ? '15%' : '8%' }}>Series</Box>
                  <Box component="th" scope="col" sx={{ width: '11%' }}>Repeticiones</Box>
                  <Box component="th" scope="col" sx={{ width: '12%' }}>Descanso</Box>
                  <Box component="th" scope="col" sx={{ width: '13%' }}>Próximo peso</Box>
                  <Box component="th" scope="col" sx={{ width: '14%' }}>Peso usado</Box>
                </tr>
              </thead>
              <tbody>
                {session.exercises.map((e) => {
                  const media = mediaOf(e);
                  const group = tags.get(e.id);
                  return (
                    <tr key={e.id}>
                      <td>
                        <Box sx={{ gap: '6pt', display: 'flex', alignItems: 'center' }}>
                          {media && <Box sx={{ display: 'flex', flexShrink: 0 }}>{([1, 2] as const).map((pose) => <Box key={pose} component="img" alt="" src={imageOf(media, pose)} sx={{ width: 28, height: 28 }} />)}</Box>}
                          <Box sx={{ minWidth: 0, '& small': { display: 'block' } }}>
                            <strong>{group && `${group.tag}. `}{e.name}</strong>
                            {e.muscle && <small>{e.muscle}</small>}
                            {e.notes && <small>{e.notes}</small>}
                            {e.video && <small><Box component="a" href={e.video} sx={{ color: 'var(--accent)' }}>Ver el vídeo de la técnica</Box></small>}
                          </Box>
                        </Box>
                      </td>
                      <td><strong>{e.sets}</strong>{setsInOrder(e) && <Box component="small" sx={{ display: 'block' }}>{setsInOrder(e)}</Box>}</td>
                      <td>{e.reps}</td>
                      <td>{group && !group.last ? 'Sin descanso' : e.rest === undefined ? '—' : restLabel(e.rest)}</td>
                      <td><strong>{nextLabel(nextWeight(state, e))}</strong></td>
                      <Box component="td" sx={{ borderLeft: `0.5pt solid ${RULE}` }} />
                    </tr>
                  );
                })}
              </tbody>
            </Box>
          </Box>
        </Box>
      ))}
      {!!routine.cardio?.length && (
        <Box sx={{ mb: '13pt', ...WHOLE }}>
          <h4>Cardio</h4>
          <Columns>{routine.cardio.map((c) => <li key={c.id}><strong>{c.name}:</strong> {cardioLabel(c)}</li>)}</Columns>
        </Box>
      )}
      {drawn && <Credit />}
    </section>
  );
}
