'use client';

import type { AppState } from 'src/types/progress';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { toISO } from 'src/lib/format';
import { parseState } from 'src/store/repository';
import { useProgress } from 'src/store/progress-context';

import { Upload } from 'src/components/upload';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { FileThumbnail } from 'src/components/file-thumbnail';

import { Page } from '../common/ui';
import { AccentShape } from '../common/widgets';

const FILES = [
  { name: 'Plan de comidas de 5 semanas', detail: 'Bloques, platos, menús y lista de la compra, con las cantidades del plan base', file: 'plan-de-comidas-5-semanas.pdf' },
  { name: 'Rutina de 6 días', detail: 'Ejercicios, series y progresión de 6 semanas', file: 'rutina-6-dias.pdf' },
  { name: 'Plan por bloques Mercadona', detail: 'Primera versión de los bloques, como referencia', file: 'plan-por-bloques-mercadona.pdf' },
];

export function FilesView() {
  const { state, update } = useProgress();
  const [incoming, setIncoming] = useState<AppState | null>(null);

  const handleExport = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `recomposicion-${toISO(new Date())}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDrop = async ([file]: File[]) => {
    if (!file) return;
    let parsed: AppState | null = null;
    try {
      parsed = parseState(JSON.parse(await file.text()));
    } catch {
      // Se trata igual que una copia no válida
    }
    if (parsed) setIncoming(parsed);
    else toast.error('Ese archivo no es una copia válida del panel');
  };

  return (
    <Page title="Archivos y copia" description="Tus documentos y una copia de seguridad de todo lo que guardas aquí.">
      <Stack spacing={3}>
        <Grid container spacing={3}>
          {FILES.map((f) => (
            <Grid key={f.file} size={{ xs: 12, md: 4 }}>
              <Card sx={{ p: 3, gap: 2, height: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <FileThumbnail file={`/docs/${f.file}`} sx={{ width: 48, height: 48 }} />
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle1">{f.name}</Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>{f.detail}</Typography>
                </Box>
                <Button href={`/docs/${f.file}`} target="_blank" rel="noopener" variant="soft" color="error" startIcon={<Iconify icon="solar:eye-bold" />}>Abrir PDF</Button>
                <AccentShape color="error" />
              </Card>
            </Grid>
          ))}
        </Grid>
        <Card>
          <CardHeader
            title="Copia de seguridad"
            subheader="De momento tus datos viven solo en este navegador. Descarga una copia después de cada medición."
            action={<Button variant="contained" startIcon={<Iconify icon="solar:download-bold" />} onClick={handleExport}>Descargar copia</Button>}
          />
          <Box sx={{ p: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Restaurar una copia</Typography>
            <Upload accept={{ 'application/json': ['.json'] }} onDrop={handleDrop} />
          </Box>
        </Card>
      </Stack>
      <ConfirmDialog
        open={!!incoming}
        onClose={() => setIncoming(null)}
        title="Restaurar copia"
        content={`Mediciones guardadas en la copia: ${incoming?.measurements.length ?? 0}. Sustituirá todo lo que hay ahora en el panel.`}
        action={
          <Button
            variant="contained"
            onClick={() => {
              if (incoming) update(() => incoming);
              setIncoming(null);
              toast.success('Copia restaurada');
            }}
          >
            Restaurar
          </Button>
        }
      />
    </Page>
  );
}
