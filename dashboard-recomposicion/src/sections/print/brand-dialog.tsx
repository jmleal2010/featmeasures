'use client';

import type { Brand } from 'src/types/coach';

import { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { readableColor } from 'src/lib/brand';
import { readLogo } from 'src/store/photo-store';
import { useCoach } from 'src/store/coach-context';

import { toast } from 'src/components/snackbar';

import { DocumentHeader } from './document';

// ----------------------------------------------------------------------

const MAX_MB = 10;
const TYPES = ['image/png', 'image/jpeg'];

/** Nombre, logo y color del profesional. Solo salen en el PDF. */
export function BrandDialog({ title, onClose }: { title: string; onClose: () => void }) {
  const { state, restore } = useCoach();
  const [brand, setBrand] = useState<Brand>(state.brand ?? {});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { name, logo, color } = brand;
  const set = (change: Brand) => {
    setError('');
    setBrand((prev) => ({ ...prev, ...change }));
  };

  const handleLogo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // para poder elegir el mismo otra vez
    if (!file) return;
    if (!TYPES.includes(file.type) || file.size > MAX_MB * 1024 * 1024) {
      setError(`El logo tiene que ser un PNG o un JPG de hasta ${MAX_MB} MB.`);
      return;
    }
    setBusy(true);
    try {
      set({ logo: await readLogo(file) });
    } catch {
      setError('No he podido leer esa imagen. Prueba con otro PNG o JPG.');
    }
    setBusy(false);
  };

  const handleSave = async () => {
    const next: Brand = { name: name?.trim() || undefined, logo, color };
    setBusy(true);
    try {
      await restore((prev) => ({ ...prev, brand: Object.values(next).some(Boolean) ? next : undefined }));
      toast.success('Marca guardada');
      onClose();
    } catch {
      setError('No se ha podido guardar: no queda sitio en este navegador. Prueba sin logo o con uno más pequeño.');
      setBusy(false);
    }
  };

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={onClose}>
      <DialogTitle>Tu marca</DialogTitle>
      {error && <Alert severity="error" sx={{ mx: 3, mb: 2, flexShrink: 0 }}>{error}</Alert>}
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Sale en el PDF de todos tus clientes. Todo es opcional.</Typography>
          <TextField label="Nombre comercial" value={name ?? ''} onChange={(e) => set({ name: e.target.value })} helperText="Sustituye a tu nombre en «Preparado por»." slotProps={{ htmlInput: { maxLength: 60 } }} />
          <div>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Logo</Typography>
            <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
              <input ref={input} hidden type="file" aria-label="Logo" accept={TYPES.join()} onChange={handleLogo} />
              <Button variant="outlined" color="inherit" loading={busy} onClick={() => input.current?.click()}>{logo ? 'Cambiar logo' : 'Elegir logo'}</Button>
              {logo && <Button color="error" onClick={() => set({ logo: undefined })}>Quitar logo</Button>}
            </Box>
            <Typography variant="caption" sx={{ mt: 1, display: 'block', color: 'text.secondary' }}>PNG o JPG de hasta {MAX_MB} MB. Se reduce al guardarlo.</Typography>
          </div>
          <div>
            <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
              {/* El selector del navegador siempre enseña un color, aunque no haya ninguno elegido */}
              <TextField type="color" label="Color" value={color ?? '#1c252e'} onChange={(e) => set({ color: e.target.value })} sx={{ width: 120 }} slotProps={{ inputLabel: { shrink: true } }} />
              {color ? <Button color="error" onClick={() => set({ color: undefined })}>Quitar color</Button> : <Typography variant="body2" sx={{ color: 'text.secondary' }}>Sin color</Typography>}
            </Box>
            <Typography variant="caption" sx={{ mt: 1, display: 'block', color: 'text.secondary' }}>
              {color && readableColor(color) !== color ? 'Es un color claro: los títulos saldrán algo más oscuros para que se lean bien.' : 'Se usa en los títulos y en la línea de la cabecera.'}
            </Typography>
          </div>
          <div>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Así quedará</Typography>
            <Box data-color-scheme="light" sx={{ p: 2, borderRadius: 1, color: 'text.primary', bgcolor: 'common.white', overflowWrap: 'anywhere', border: (theme) => `1px solid ${theme.vars.palette.divider}` }}>
              <DocumentHeader title={title} brand={brand} sx={{ mb: 0 }} />
            </Box>
          </div>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" loading={busy} onClick={handleSave}>Guardar</Button>
      </DialogActions>
    </Dialog>
  );
}
