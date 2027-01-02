'use client';

import type { ClientPhoto } from 'src/types/coach';

import dayjs from 'dayjs';
import { useState } from 'react';
import dynamic from 'next/dynamic';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import ButtonBase from '@mui/material/ButtonBase';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { fDate } from 'src/lib/format';
import { newId, todayISO } from 'src/lib/coach';
import { useCoach } from 'src/store/coach-context';
import { useProgress } from 'src/store/progress-context';
import { usePhoto, readPhoto, photoStore } from 'src/store/photo-store';

import { Upload } from 'src/components/upload';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

// Solo hacen falta al comparar o al añadir una foto
const CompareDialog = dynamic(() => import('./compare-dialog').then((m) => m.CompareDialog));
const DatePicker = dynamic(() => import('@mui/x-date-pickers/DatePicker').then((m) => m.DatePicker), { loading: () => <Skeleton variant="rounded" height={56} /> });

export const POSES: Record<ClientPhoto['pose'], string> = { front: 'Frente', side: 'Perfil', back: 'Espalda', other: 'Otra' };

/** Miniatura que se abre en grande */
export function PhotoThumb({ photo, size = 1 }: { photo: ClientPhoto; size?: number | string }) {
  const src = usePhoto(photo.id);
  const [open, setOpen] = useState(false);
  const { client } = useProgress();
  const { updateClient } = useCoach();
  const label = `${POSES[photo.pose]}, ${fDate(photo.date)}`;

  const handleDelete = async () => {
    setOpen(false);
    updateClient(client.id, (c) => ({ ...c, photos: c.photos.filter((p) => p.id !== photo.id) }));
    await photoStore.remove(photo.id).catch(() => {});
    toast.success('Foto borrada');
  };

  return (
    <>
      <ButtonBase aria-label={`Ver foto: ${label}`} onClick={() => setOpen(true)} sx={{ width: size, aspectRatio: '3/4', overflow: 'hidden', borderRadius: 1.5, bgcolor: 'background.neutral' }}>
        {src ? (
          <Box component="img" src={src} alt={label} sx={{ width: 1, height: 1, objectFit: 'cover' }} />
        ) : (
          <Iconify icon="solar:gallery-wide-bold" sx={{ color: 'text.disabled' }} />
        )}
      </ButtonBase>
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm">
        <DialogTitle sx={{ pb: 1 }}>{label}</DialogTitle>
        <DialogContent>
          {src ? <Box component="img" src={src} alt={label} sx={{ width: 1, borderRadius: 1.5 }} /> : <Typography variant="body2">La foto no está en este navegador.</Typography>}
          {photo.note && <Typography variant="body2" sx={{ mt: 2, color: 'text.secondary' }}>{photo.note}</Typography>}
        </DialogContent>
        <DialogActions>
          <Button color="error" onClick={handleDelete}>Borrar foto</Button>
          <Box sx={{ flexGrow: 1 }} />
          <Button variant="outlined" color="inherit" onClick={() => setOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

// ----------------------------------------------------------------------

export function PhotoDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && <PhotoForm onClose={onClose} />}
    </Dialog>
  );
}

function PhotoForm({ onClose }: { onClose: () => void }) {
  const { client } = useProgress();
  const { updateClient } = useCoach();
  const [file, setFile] = useState<File | null>(null);
  const [date, setDate] = useState<string | null>(todayISO());
  const [pose, setPose] = useState<ClientPhoto['pose']>('front');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!file || !date) return;
    setSaving(true);
    try {
      const photo: ClientPhoto = { id: newId(), date, pose, note: note.trim() };
      await photoStore.put(photo.id, await readPhoto(file));
      updateClient(client.id, (c) => ({ ...c, photos: [...c.photos, photo] }));
      toast.success('Foto guardada');
      onClose();
    } catch {
      toast.error('No he podido guardar esa foto. Prueba con un JPG o PNG.');
      setSaving(false);
    }
  };

  return (
    <>
      <DialogTitle>Añadir foto</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Upload accept={{ 'image/*': [] }} value={file} onDrop={([first]) => first && setFile(first)} onDelete={() => setFile(null)} />
          <TextField select label="Postura" value={pose} onChange={(e) => setPose(e.target.value as ClientPhoto['pose'])}>
            {Object.entries(POSES).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
          </TextField>
          <DatePicker label="Fecha" disableFuture value={date ? dayjs(date) : null} onChange={(value) => setDate(value?.isValid() ? value.format('YYYY-MM-DD') : null)} />
          <TextField label="Nota (opcional)" value={note} onChange={(e) => setNote(e.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }} />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" loading={saving} disabled={!file || !date} onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </>
  );
}

// ----------------------------------------------------------------------

/** Fotos del cliente, las más recientes primero */
export function PhotosCard({ limit }: { limit?: number }) {
  const { client } = useProgress();
  const [open, setOpen] = useState(false);
  const [comparing, setComparing] = useState(false);
  const comparable = client.photos.some((a, i) => client.photos.findIndex((b) => b.pose === a.pose) < i);
  const photos = [...client.photos].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
  return (
    <Card>
      <CardHeader
        title="Fotos de progreso"
        subheader={client.photos.length ? undefined : 'Todavía no hay ninguna'}
        action={
          <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {comparable && <Button size="small" variant="outlined" color="inherit" onClick={() => setComparing(true)}>Comparar</Button>}
            <Button size="small" variant="soft" color="primary" startIcon={<Iconify icon="solar:camera-add-bold" />} onClick={() => setOpen(true)}>Añadir foto</Button>
          </Box>
        }
      />
      <Box sx={{ p: 3, gap: 2, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))' }}>
        {photos.map((p) => (
          <Box key={p.id} sx={{ textAlign: 'center' }}>
            <PhotoThumb photo={p} />
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>{POSES[p.pose]} · {fDate(p.date)}</Typography>
          </Box>
        ))}
      </Box>
      <PhotoDialog open={open} onClose={() => setOpen(false)} />
      {comparing && <CompareDialog onClose={() => setComparing(false)} />}
    </Card>
  );
}
