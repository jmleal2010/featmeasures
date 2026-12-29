'use client';

import type { CiqualFood } from 'src/lib/ciqual';
import type { FoodMatch } from 'src/store/food-search';
import type { Food, Nutrient, GroupType } from 'src/types/plan';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { useRef, useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Accordion from '@mui/material/Accordion';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import Autocomplete from '@mui/material/Autocomplete';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import CircularProgress from '@mui/material/CircularProgress';

import { num } from 'src/lib/format';
import { GROUPS } from 'src/lib/plan';
import { kcal } from 'src/lib/nutrition';
import { useCoach } from 'src/store/coach-context';
import { guessGroup, FOOD_SOURCE, foodDetails, searchFoods } from 'src/store/food-search';
import { storeOf, ALLERGENS, NUTRIENTS, allergensOf, nutrientsOf, ALLERGEN_KEYS, NUTRIENT_KEYS, BASIC_NUTRIENTS } from 'src/lib/food';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';

import { CiqualSearch } from './ciqual-search';

// ----------------------------------------------------------------------

export const GROUP_KEYS = Object.keys(GROUPS) as GroupType[];
const BY_HAND = 'Añadido a mano';

const grams = z.number({ error: 'Rellena este campo' }).min(0, 'Mínimo 0').max(100, 'Máximo 100');
const allergen = z.array(z.enum(ALLERGEN_KEYS));
const schema = z
  .object({
    name: z.string().trim().min(1, 'Escribe el nombre').max(60, 'Máximo 60 caracteres'),
    group: z.enum(['P', 'V', 'H', 'F', 'G']),
    store: z.string().trim().max(60, 'Máximo 60 caracteres'),
    p: grams,
    c: grams,
    f: grams,
    extra: z.object(
      Object.fromEntries(NUTRIENT_KEYS.map((key) => [key, z.number().min(0, 'Mínimo 0').max(NUTRIENTS[key].max, `Máximo ${NUTRIENTS[key].max}`).nullable()])) as Record<Nutrient, z.ZodNullable<z.ZodNumber>>
    ),
    contains: allergen,
    traces: allergen,
    note: z.string().trim().max(300, 'Máximo 300 caracteres'),
    checked: z.boolean(),
  })
  .refine((v) => v.p + v.c + v.f <= 101, { path: ['p'], message: 'Suman más de 100 g' });
type Output = z.output<typeof schema>;
type Input = Omit<Output, 'p' | 'c' | 'f'> & Record<'p' | 'c' | 'f', number | null>;

type Props = { foodKey: string; food?: Food; group: GroupType; onSave: (food: Food) => void; onClose: () => void };

export function FoodDialog({ open, ...other }: Props & { open: boolean }) {
  return (
    <Dialog open={open} onClose={other.onClose} fullWidth maxWidth="sm">
      {open && <FoodForm {...other} />}
    </Dialog>
  );
}

const extraValues = (extra: Food['extra']) =>
  Object.fromEntries(NUTRIENT_KEYS.map((key) => [key, extra?.[key] ?? null])) as Record<Nutrient, number | null>;

function FoodForm({ foodKey, food, group, onSave, onClose }: Props) {
  const { nutritionist } = useCoach().state;
  const allergens = allergensOf(foodKey, food);
  const micros = nutrientsOf(foodKey, food);
  // Fuera del modo nutricionista no se guardan las equivalencias propuestas: no las ha visto
  const saved = nutritionist || food?.equivalent ? micros : { extra: food?.extra, equivalent: null };
  const [equivalent, setEquivalent] = useState<CiqualFood | null>(
    saved.equivalent && { ...saved.equivalent, extra: Object.fromEntries(saved.equivalent.nutrients.map((n) => [n, micros.extra[n]])) }
  );
  const [found, setFound] = useState<FoodMatch | null>(null);
  const [loading, setLoading] = useState(false);
  const picked = useRef('');

  const methods = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      name: food?.name ?? '',
      group,
      store: (food && storeOf(food)) ?? '',
      p: food?.p ?? null,
      c: food?.c ?? null,
      f: food?.f ?? null,
      extra: extraValues(saved.extra),
      contains: allergens.contains,
      traces: allergens.traces,
      note: allergens.note,
      checked: allergens.checked,
    },
  });
  const { setValue, getValues } = methods;

  const handlePick = async (match: FoodMatch) => {
    picked.current = match.code;
    setFound(match);
    (['name', 'p', 'c', 'f'] as const).forEach((key) => setValue(key, match[key], { shouldValidate: true }));
    setValue('store', match.store ?? '');
    if (!food) setValue('group', guessGroup(match));
    setValue('extra', extraValues(match.extra));
    setEquivalent(null);
    // Los de otro producto no valen para este
    setValue('contains', []);
    setValue('traces', []);
    setValue('checked', false);
    setLoading(true);
    try {
      const details = await foodDetails(match.code);
      if (picked.current !== match.code) return; // ya se ha elegido otro
      const typed = getValues('extra');
      setValue('extra', { ...typed, ...details.extra });
      // Lo que se haya marcado mientras tanto se conserva
      const contains = [...new Set([...getValues('contains'), ...details.contains])];
      setValue('contains', contains);
      setValue('traces', [...new Set([...getValues('traces'), ...details.traces])].filter((a) => !contains.includes(a)));
    } catch {
      if (picked.current === match.code) toast.warning('No he podido traer los alérgenos: míralos en la etiqueta');
    }
    if (picked.current === match.code) setLoading(false);
  };

  const handleEquivalent = (next: CiqualFood | null) => {
    const current = getValues('extra');
    // Lo de la etiqueta o escrito a mano vale más: solo se rellenan los huecos y lo de la equivalencia anterior
    const merged = NUTRIENT_KEYS.map((key) => {
      const own = current[key] !== null && current[key] !== equivalent?.extra[key];
      return [key, own ? current[key] : (next?.extra[key] ?? null)];
    });
    setValue('extra', Object.fromEntries(merged));
    setEquivalent(next);
  };

  const onSubmit = methods.handleSubmit(({ contains, traces, note, checked, extra, store, ...data }) => {
    const same = (a?: Pick<Food, 'p' | 'c' | 'f'> | null) => !!a && a.p === data.p && a.c === data.c && a.f === data.f;
    const link = equivalent && {
      code: equivalent.code,
      name: equivalent.name,
      nutrients: NUTRIENT_KEYS.filter((key) => extra[key] !== null && extra[key] === equivalent.extra[key]),
    };
    // Con el valor vacío se vuelve a proponer la equivalencia del plan base
    const reviewed = nutritionist || !!found || !!link;
    const values = Object.fromEntries(Object.entries(extra).filter(([, value]) => value !== null));
    onSave({
      ...data,
      source: same(found) ? FOOD_SOURCE : same(food) ? food!.source : BY_HAND,
      ...(store && { store }),
      ...(Object.keys(values).length && { extra: values }),
      ...(reviewed ? { equivalent: link } : food?.equivalent !== undefined && { equivalent: food.equivalent }),
      allergens: { contains, traces: traces.filter((a) => !contains.includes(a)), note, checked },
    });
    toast.success('Alimento guardado');
    onClose();
  });

  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>{food ? 'Editar alimento' : 'Nuevo alimento'}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <FoodSearch onPick={handlePick} />
          {found && (
            <Alert severity="info">
              Rellenado con {FOOD_SOURCE}, que completan sus usuarios: compáralo con la etiqueta.{loading && ' Buscando alérgenos…'}
            </Alert>
          )}
          <Field.Text name="name" label="Nombre" />
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <Field.Text name="store" label="Supermercado (opcional)" />
            <Field.Select name="group" label="Grupo">
              {GROUP_KEYS.map((t) => <MenuItem key={t} value={t}>{GROUPS[t].label}</MenuItem>)}
            </Field.Select>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Valores por 100 g, los de la etiqueta.</Typography>
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
            {[['p', 'Proteína'], ['c', 'Carbos'], ['f', 'Grasas']].map(([name, label]) => (
              <div key={name}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>{label}</Typography>
                <Field.NumberInput name={name} label={label} captionText="g" min={0} max={100} step={0.5} />
              </div>
            ))}
          </Box>

          <div>
            <Typography variant="overline" sx={{ color: 'text.disabled' }}>Alérgenos</Typography>
            <Box sx={{ mt: 1.5, gap: 2, display: 'flex', flexDirection: 'column' }}>
              {[['contains', 'Contiene'], ['traces', 'Puede contener trazas de']].map(([name, label]) => (
                <Field.Autocomplete
                  key={name}
                  multiple
                  disableCloseOnSelect
                  name={name}
                  label={label}
                  options={ALLERGEN_KEYS}
                  getOptionLabel={(key) => ALLERGENS[key as keyof typeof ALLERGENS]}
                />
              ))}
              <Field.Text name="note" label="Nota sobre alérgenos o trazas (opcional)" multiline minRows={2} />
              <Field.Switch name="checked" label="He comprobado la etiqueta" helperText="Mientras no lo marques, saldrá como «Sin comprobar»." />
            </Box>
          </div>

          <Accordion disableGutters defaultExpanded={nutritionist} variant="outlined" sx={{ borderRadius: 1.5, '&::before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<Iconify icon="eva:arrow-ios-downward-fill" />} sx={{ px: 2 }}>
              <Typography variant="subtitle2">Fibra, azúcares, sal y micronutrientes (opcional)</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ px: 2, pb: 2 }}>
              {nutritionist && (
                <Box sx={{ mb: 3, gap: 2, display: 'flex', flexDirection: 'column' }}>
                  <CiqualSearch onPick={handleEquivalent} />
                  <Alert severity="info" action={equivalent && <Button color="inherit" size="small" onClick={() => handleEquivalent(null)}>Quitar</Button>}>
                    {equivalent ? `Equivalente: ${equivalent.name}. Solo rellena lo que no venga de la etiqueta. Comprueba que es el mismo alimento.` : 'Sin equivalente. Elige uno para rellenar los datos que falten.'}
                  </Alert>
                </Box>
              )}
              <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}>
                {(nutritionist ? NUTRIENT_KEYS : BASIC_NUTRIENTS).map((key) => (
                  <div key={key}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>{NUTRIENTS[key].label}</Typography>
                    <Field.NumberInput name={`extra.${key}`} label={NUTRIENTS[key].label} captionText={NUTRIENTS[key].unit} min={0} max={NUTRIENTS[key].max} step={NUTRIENTS[key].unit === 'mg' ? 10 : 0.1} />
                  </div>
                ))}
              </Box>
            </AccordionDetails>
          </Accordion>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained">Guardar</Button>
      </DialogActions>
    </Form>
  );
}

// ----------------------------------------------------------------------

const MIN_LETTERS = 3;

/** Buscar un producto para rellenar la ficha. Si el servicio falla, se escribe a mano. */
function FoodSearch({ onPick }: { onPick: (match: FoodMatch) => void }) {
  const [text, setText] = useState('');
  const [options, setOptions] = useState<FoodMatch[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const query = text.trim();

  useEffect(() => {
    setOptions([]);
    if (query.length < MIN_LETTERS) {
      setStatus('idle');
      return undefined;
    }
    setStatus('loading');
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchFoods(query, controller.signal)
        .then((matches) => {
          if (controller.signal.aborted) return;
          setOptions(matches);
          setStatus('done');
        })
        .catch(() => !controller.signal.aborted && setStatus('error'));
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <Autocomplete
      fullWidth
      value={null}
      blurOnSelect
      inputValue={text}
      options={options}
      filterOptions={(x) => x}
      loading={status === 'loading'}
      loadingText="Buscando…"
      noOptionsText={status === 'error' ? 'El buscador no responde. Rellénalo a mano.' : query.length < MIN_LETTERS ? 'Escribe al menos 3 letras' : 'Sin resultados. Rellénalo a mano.'}
      getOptionLabel={(option) => option.name}
      getOptionKey={(option) => option.code}
      onInputChange={(_, value, reason) => reason !== 'reset' && setText(value)}
      onChange={(_, match) => {
        if (!match) return;
        setText('');
        onPick(match);
      }}
      renderOption={({ key, ...props }, option) => (
        <Box component="li" key={key} {...props} sx={{ gap: 2, justifyContent: 'space-between !important' }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere' }}>{option.name}</Typography>
            <Typography variant="caption" component="p" sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
              {[...new Set([option.brand, option.store].filter(Boolean))].join(' · ') || 'Sin marca'}
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ flexShrink: 0, textAlign: 'right', color: 'text.secondary' }}>
            {num(kcal(option))} kcal<br />P {num(option.p, 1)} · C {num(option.c, 1)} · G {num(option.f, 1)}
          </Typography>
        </Box>
      )}
      // Enter elige un resultado: no debe enviar el formulario
      onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Buscar un producto para rellenarlo"
          placeholder="Queso fresco batido Hacendado"
          helperText={<>Datos de <Link href="https://es.openfoodfacts.org" target="_blank" rel="noopener">{FOOD_SOURCE}</Link>, con licencia ODbL.</>}
          slotProps={{
            input: {
              ...params.InputProps,
              startAdornment: <Iconify icon="eva:search-fill" sx={{ ml: 1, color: 'text.disabled' }} />,
              endAdornment: <>{status === 'loading' && <CircularProgress size={18} color="inherit" />}{params.InputProps.endAdornment}</>,
            },
          }}
        />
      )}
    />
  );
}
