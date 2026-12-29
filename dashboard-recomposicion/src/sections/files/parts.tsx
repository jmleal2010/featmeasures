'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';

import { Upload } from 'src/components/upload';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { FileThumbnail } from 'src/components/file-thumbnail';

import { useAccess } from 'src/auth/session';

import { AccentShape } from '../common/widgets';

const FILES = [
  { name: 'Plan de comidas de 5 semanas', detail: 'Bloques, platos, menús y lista de la compra, con las cantidades del plan base', file: 'plan-de-comidas-5-semanas.pdf', part: 'food' },
  { name: 'Rutina de 6 días', detail: 'Ejercicios, series y progresión de 6 semanas', file: 'rutina-6-dias.pdf', part: 'training' },
  { name: 'Plan por bloques Mercadona', detail: 'Primera versión de los bloques, como referencia', file: 'plan-por-bloques-mercadona.pdf', part: 'food' },
] as const;

export function BaseDocuments() {
  const access = useAccess();
  return (
    <Grid container spacing={3}>
      {FILES.filter((f) => access[f.part]).map((f) => (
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
  );
}

type BackupCardProps = { subheader: string; onDownload: () => Promise<void>; onFile: (file: File) => void };

export function BackupCard({ subheader, onDownload, onFile }: BackupCardProps) {
  const handleDownload = () => onDownload().catch(() => toast.error('No he podido crear la copia. Si hay muchos archivos, prueba con la de cada cliente.'));
  return (
    <Card>
      <CardHeader
        title="Copia de seguridad"
        subheader={subheader}
        action={<Button variant="contained" startIcon={<Iconify icon="solar:download-bold" />} onClick={handleDownload}>Descargar copia</Button>}
      />
      <Box sx={{ p: 3 }}>
        <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Restaurar una copia</Typography>
        <Upload accept={{ 'application/json': ['.json'] }} onDrop={([file]: File[]) => file && onFile(file)} />
      </Box>
    </Card>
  );
}
