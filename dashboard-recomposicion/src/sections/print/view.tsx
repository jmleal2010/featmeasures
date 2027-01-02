'use client';

import type { DocumentParts } from './document';

import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Portal from '@mui/material/Portal';
import Checkbox from '@mui/material/Checkbox';
import MenuItem from '@mui/material/MenuItem';
import FormGroup from '@mui/material/FormGroup';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';

import { toISO } from 'src/lib/format';
import { fileTitle } from 'src/lib/print';
import { useProgress } from 'src/store/progress-context';

import { Iconify } from 'src/components/iconify';

import { useAccess } from 'src/auth/session';

import { Page } from '../common/ui';
import { ClientDocument } from './document';

// ----------------------------------------------------------------------

const BrandDialog = dynamic(() => import('./brand-dialog').then((m) => m.BrandDialog));

const FOOT = "font: 8pt 'Source Sans 3 Variable', Arial, sans-serif; color: #566068;";

/** Al imprimir solo queda el documento, que cuelga de `body`: así ni el menú ni la cabecera estorban a los saltos de página */
const printCss = (title: string) => `
@page { size: A4; margin: 12mm 13mm 14mm; @bottom-left { content: "${title}"; ${FOOT} } @bottom-right { content: "Página " counter(page) " de " counter(pages); ${FOOT} } }
.client-document { display: none; }
@media print {
  html, body { display: block; height: auto; min-height: 0; background: #fff !important; color-scheme: light; }
  body > * { display: none !important; }
  body > .client-document { display: block !important; }
}`;

const ALL = 'all';

const FOOD_PARTS: { key: keyof DocumentParts; label: string }[] = [
  { key: 'menu', label: 'Menú' },
  { key: 'macros', label: 'Calorías y macros del menú' },
  { key: 'shopping', label: 'Lista de la compra' },
  { key: 'options', label: 'Opciones para cambiar una comida' },
];
const ROUTINE_PART = { key: 'routine' as const, label: 'Rutina' };

/** Lo que se le manda al cliente. El PDF lo hace el navegador desde su ventana de imprimir. */
export function PrintView({ week, fromRoutine }: { week: number; fromRoutine: boolean }) {
  const { client, diet } = useProgress();
  const { food, training } = useAccess();
  const [branding, setBranding] = useState(false);
  const [weeks, setWeeks] = useState(diet.weeks[week - 1] ? String(week - 1) : '0');
  const [picked, setPicked] = useState<DocumentParts>({ menu: !fromRoutine, shopping: !fromRoutine, options: false, routine: fromRoutine, macros: true });

  // Cada perfil entrega solo lo suyo
  const parts: DocumentParts = {
    menu: food && picked.menu,
    shopping: food && picked.shopping,
    options: food && picked.options,
    routine: training && (picked.routine || !food),
    macros: food && picked.menu && picked.macros,
  };
  const withFood = parts.menu || parts.shopping || parts.options;
  const choices = [...(food ? FOOD_PARTS : []), ...(food && training ? [ROUTINE_PART] : [])];
  const kind = withFood && parts.routine ? 'Plan' : parts.routine ? 'Rutina' : parts.menu || parts.options ? 'Menú' : 'Lista de la compra';
  const title = fileTitle(kind, client.name, toISO(new Date()));

  // También si imprime con el teclado
  useEffect(() => {
    let before: string | null = null;
    const start = () => {
      before ??= document.title;
      document.title = title;
    };
    const end = () => {
      if (before !== null) document.title = before;
      before = null;
    };
    window.addEventListener('beforeprint', start);
    window.addEventListener('afterprint', end);
    return () => {
      end();
      window.removeEventListener('beforeprint', start);
      window.removeEventListener('afterprint', end);
    };
  }, [title]);

  const content = <ClientDocument kind={kind} parts={parts} weeks={weeks === ALL ? diet.weeks.map((_, i) => i) : [Number(weeks)]} />;

  return (
    <Page title="Plan en PDF" description={`Lo que le mandas a ${client.name}. Repásalo antes: sale tal como lo ves aquí${food ? ', con las cantidades aprobadas' : ''}.`} action={<Button variant="outlined" color="inherit" onClick={() => setBranding(true)}>Tu marca</Button>}>
      <style>{printCss(fileTitle(kind, client.name, ''))}</style>
      <Box sx={{ gap: 3, display: 'grid', alignItems: 'start', gridTemplateColumns: { xs: '1fr', lg: '300px 1fr' }, '& > *': { minWidth: 0 } }}>
        <Card sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            {!!choices.length && (
              <div>
                <Typography variant="subtitle2" component="h2" sx={{ mb: 1 }}>Qué incluir</Typography>
                <FormGroup>
                  {choices.map(({ key, label }) => (
                    <FormControlLabel key={key} label={label} control={<Checkbox checked={picked[key] && (key !== 'macros' || picked.menu)} disabled={key === 'macros' && !picked.menu} onChange={(_, checked) => setPicked({ ...picked, [key]: checked })} />} />
                  ))}
                </FormGroup>
              </div>
            )}
            {food && (
              <TextField select label="Semanas" value={weeks} disabled={!withFood} onChange={(e) => setWeeks(e.target.value)}>
                {diet.weeks.map((_, i) => <MenuItem key={i} value={String(i)}>Semana {i + 1}</MenuItem>)}
                {diet.weeks.length > 1 && <MenuItem value={ALL}>Las {diet.weeks.length} semanas</MenuItem>}
              </TextField>
            )}
            <Button size="large" variant="contained" disabled={!withFood && !parts.routine} startIcon={<Iconify icon="solar:download-bold" />} onClick={() => window.print()}>Descargar PDF</Button>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>Se abre la ventana de imprimir. En destino o impresora, elige «Guardar como PDF».</Typography>
          </Stack>
        </Card>
        <Card sx={{ p: { xs: 2, sm: 5 }, bgcolor: 'common.white', borderRadius: 1 }}>
          {withFood || parts.routine ? content : <Typography variant="body2" sx={{ color: 'grey.600' }}>Marca algo para incluir.</Typography>}
        </Card>
      </Box>
      {branding && <BrandDialog title={`${kind} de ${client.name}`} onClose={() => setBranding(false)} />}
      <Portal><div className="client-document">{content}</div></Portal>
    </Page>
  );
}
