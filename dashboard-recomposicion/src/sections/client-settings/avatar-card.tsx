'use client';

import type { Client } from 'src/types/coach';

import { useState } from 'react';

import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { useCoach } from 'src/store/coach-context';
import { readAvatar } from 'src/store/photo-store';

import { toast } from 'src/components/snackbar';
import { UploadAvatar } from 'src/components/upload';

const MAX_MB = 10;

/** Foto de perfil, como en la cuenta de Minimals. Se guarda en cuanto se elige. */
export function AvatarCard({ client }: { client: Client }) {
  const { updateClient } = useCoach();
  const [saving, setSaving] = useState(false);
  const setAvatar = (avatar?: string) => updateClient(client.id, (c) => ({ ...c, avatar }));

  const handleDrop = async ([file]: File[]) => {
    if (!file) return;
    setSaving(true);
    try {
      setAvatar(await readAvatar(file));
      toast.success('Foto guardada');
    } catch {
      toast.error('No he podido leer esa imagen. Prueba con un JPG o PNG.');
    }
    setSaving(false);
  };

  return (
    <Card sx={{ pt: 5, pb: 4, px: 3, textAlign: 'center' }}>
      <UploadAvatar
        value={client.avatar ?? null}
        disabled={saving}
        maxSize={MAX_MB * 1024 * 1024}
        onDrop={handleDrop}
        helperText={
          <Typography variant="caption" sx={{ mt: 3, mx: 'auto', display: 'block', color: 'text.disabled' }}>
            JPG, PNG o WebP de hasta {MAX_MB} MB.
            <br /> Se recorta en círculo por el centro.
          </Typography>
        }
      />
      {client.avatar && (
        <Button variant="soft" color="error" sx={{ mt: 3 }} onClick={() => { setAvatar(); toast.success('Foto quitada'); }}>Quitar foto</Button>
      )}
    </Card>
  );
}
