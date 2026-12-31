'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { num, toISO, fDate } from 'src/lib/format';
import { storagePercent, STORAGE_WARNING } from 'src/lib/backup-reminder';

import { Upload } from 'src/components/upload';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

import { BACKUP_ERROR } from './backup-notices';

/** Cuándo se hizo la última copia completa y cuánto sitio queda para los datos */
export function BackupStatus({ last }: { last?: number }) {
  const percent = storagePercent({ ...localStorage });
  const full = percent >= STORAGE_WARNING;
  return (
    <Stack spacing={2} sx={{ mb: 3 }}>
      <Typography variant="body2">
        Última copia completa: <strong>{last ? fDate(toISO(new Date(last))) : 'todavía ninguna'}</strong>
      </Typography>
      <div>
        <Typography variant="body2" sx={{ mb: 1 }}>
          Espacio usado: <strong>{num(percent)} %</strong> de unos 5 MB
        </Typography>
        <LinearProgress variant="determinate" color={full ? 'error' : 'primary'} value={Math.min(100, percent)} aria-label="Espacio usado" sx={{ height: 8 }} />
        <Typography variant="caption" component="p" sx={{ mt: 1, color: 'text.secondary' }}>
          Es el tope aproximado del navegador para todas las cuentas que se usen en él. Las fotos y los archivos van aparte y no cuentan.
        </Typography>
      </div>
      {full && (
        <Alert severity="warning">
          Queda poco espacio. Cuando se llene, los cambios nuevos no se guardarán. Descarga una copia y borra los clientes que ya no lleves: antes, guarda la copia de cada uno desde su ficha.
        </Alert>
      )}
    </Stack>
  );
}

type BackupCardProps = { subheader: string; onDownload: () => Promise<void>; onFile: (file: File) => void; children?: React.ReactNode };

export function BackupCard({ subheader, onDownload, onFile, children }: BackupCardProps) {
  const handleDownload = () => onDownload().catch(() => toast.error(BACKUP_ERROR));
  return (
    <Card>
      <CardHeader
        title="Copia de seguridad"
        subheader={subheader}
        action={<Button variant="contained" startIcon={<Iconify icon="solar:download-bold" />} onClick={handleDownload}>Descargar copia</Button>}
      />
      <Box sx={{ p: 3 }}>
        {children}
        <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Restaurar una copia</Typography>
        <Upload accept={{ 'application/json': ['.json'] }} onDrop={([file]: File[]) => file && onFile(file)} />
      </Box>
    </Card>
  );
}
