'use client';

import type { ClientPhoto } from 'src/types/coach';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { usePhoto } from 'src/store/photo-store';
import { num, fDate, signed } from 'src/lib/format';
import { useProgress } from 'src/store/progress-context';
import { nearMeasurement } from 'src/lib/extra-measures';

import { POSES } from './photos';

// ----------------------------------------------------------------------

/** Antes y después: dos fotos de la misma postura, lado a lado. Salen enteras, sin recortar ni retocar. */
export function CompareDialog({ onClose }: { onClose: () => void }) {
  const { client, state } = useProgress();
  const photosOf = (value: ClientPhoto['pose']) => client.photos.filter((p) => p.pose === value).sort((a, b) => a.date.localeCompare(b.date));
  const poses = (Object.keys(POSES) as ClientPhoto['pose'][]).filter((p) => photosOf(p).length > 1);
  const [pose, setPose] = useState(poses[0]);
  const [picked, setPicked] = useState<(string | null)[]>([null, null]);

  const photos = photosOf(pose);
  // Sin elegir: la primera y la última
  const sides = [photos.find((p) => p.id === picked[0]) ?? photos[0], photos.find((p) => p.id === picked[1]) ?? photos[photos.length - 1]];
  const near = sides.map((p) => nearMeasurement(state.measurements, p.date));
  const [from, to] = [...near].sort((a, b) => (a?.date ?? '').localeCompare(b?.date ?? ''));

  // Dos fotos del mismo día se distinguen por su nota o por su número
  const label = (photo: ClientPhoto) => {
    const same = photos.filter((p) => p.date === photo.date);
    return same.length > 1 ? `${fDate(photo.date)} · ${photo.note || `foto ${same.indexOf(photo) + 1}`}` : fDate(photo.date);
  };

  return (
    <Dialog open fullWidth maxWidth="md" onClose={onClose}>
      <DialogTitle>Comparar fotos</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, rowGap: 2, columnGap: { xs: 1, sm: 2 }, display: 'grid', gridTemplateColumns: '1fr 1fr', '& > *': { minWidth: 0 } }}>
          <TextField select label="Postura" value={pose} onChange={(e) => { setPose(e.target.value as ClientPhoto['pose']); setPicked([null, null]); }} sx={{ gridColumn: '1 / -1' }}>
            {poses.map((p) => <MenuItem key={p} value={p}>{POSES[p]}</MenuItem>)}
          </TextField>
          {sides.map((photo, i) => (
            <Box key={i} sx={{ gap: 1.5, display: 'flex', flexDirection: 'column' }}>
              <TextField select label={i ? 'Segunda foto' : 'Primera foto'} value={photo.id} onChange={(e) => setPicked(picked.map((id, j) => (j === i ? e.target.value : id)))}>
                {photos.map((p) => <MenuItem key={p.id} value={p.id}>{label(p)}</MenuItem>)}
              </TextField>
              <Photo key={photo.id} photo={photo} />
              <div>
                <Typography variant="subtitle2">{fDate(photo.date)}</Typography>
                {near[i] ? (
                  <>
                    <Typography variant="body2">{num(near[i].weight, 1)} kg · {num(near[i].waist, 1)} cm de cintura</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>Medición del {fDate(near[i].date)}</Typography>
                  </>
                ) : (
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>Sin mediciones a una semana o menos.</Typography>
                )}
              </div>
            </Box>
          ))}
          {from && to && (
            <Box sx={{ p: 2, borderRadius: 1.5, gridColumn: '1 / -1', bgcolor: 'background.neutral' }}>
              {from.date === to.date ? (
                <Typography variant="body2">Las dos fotos van con la misma medición: no hay diferencia que mostrar.</Typography>
              ) : (
                <>
                  <Typography variant="subtitle2">{signed(to.weight - from.weight)} kg · {signed(to.waist - from.waist)} cm de cintura</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>De la medición del {fDate(from.date)} a la del {fDate(to.date)}</Typography>
                </>
              )}
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
}

function Photo({ photo }: { photo: ClientPhoto }) {
  const src = usePhoto(photo.id);
  return (
    <Box sx={{ width: 1, display: 'flex', overflow: 'hidden', maxHeight: '45vh', aspectRatio: '3/4', borderRadius: 1.5, alignItems: 'center', justifyContent: 'center', bgcolor: 'background.neutral' }}>
      {src && <Box component="img" src={src} alt={`${POSES[photo.pose]}, ${fDate(photo.date)}`} sx={{ width: 1, height: 1, objectFit: 'contain' }} />}
      {src === null && <Typography variant="body2" sx={{ p: 2, textAlign: 'center' }}>La foto no está en este navegador.</Typography>}
    </Box>
  );
}
