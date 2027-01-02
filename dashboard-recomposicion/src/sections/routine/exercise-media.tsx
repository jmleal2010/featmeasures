'use client';

import type { BoxProps } from '@mui/material/Box';
import type { ExerciseInfo } from 'src/lib/exercises';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { imageOf, searchNames } from 'src/lib/exercises';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

/** Nombres y textos de todos los ejercicios. Pesan: se cargan la primera vez que hacen falta. */
export function useExercises() {
  const [list, setList] = useState<ExerciseInfo[]>([]);
  useEffect(() => {
    let active = true;
    import('src/data/exercises.json').then((m) => active && setList(m.default)).catch(() => {});
    return () => { active = false; };
  }, []);
  return list;
}

/** Alterna la posición inicial y la final. Quieto si el dispositivo pide menos movimiento. */
export function ExerciseImage({ media, still, alt = '', sx, ...other }: { media: string; still?: boolean; alt?: string } & BoxProps) {
  const image = { top: 0, left: 0, width: 1, height: 1, objectFit: 'cover', position: 'absolute' } as const;
  return (
    <Box sx={[{ width: 1, flexShrink: 0, aspectRatio: '1', overflow: 'hidden', position: 'relative', borderRadius: 1.5, bgcolor: 'background.neutral' }, ...(Array.isArray(sx) ? sx : [sx])]} {...other}>
      <Box component="img" loading="lazy" src={imageOf(media, 1)} alt={alt} sx={image} />
      {!still && (
        <Box
          component="img"
          loading="lazy"
          src={imageOf(media, 2)}
          alt=""
          sx={{
            ...image,
            opacity: 0,
            '@keyframes pose': { '0%, 35%': { opacity: 0 }, '50%, 85%': { opacity: 1 }, '100%': { opacity: 0 } },
            '@media (prefers-reduced-motion: no-preference)': { animation: 'pose 2.4s ease-in-out infinite' },
          }}
        />
      )}
    </Box>
  );
}

/** Lo pide la licencia de las ilustraciones */
export const Credit = () => (
  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
    Ilustraciones y textos: <Link href="https://repdb.co" target="_blank" rel="noopener" color="inherit">Exercise data by RepDB (repdb.co)</Link>
  </Typography>
);

// ----------------------------------------------------------------------

/** Miniatura que abre cómo se hace */
export function ExerciseThumb({ media, name, size = 56 }: { media: string; name: string; size?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonBase aria-label={`Ver cómo se hace ${name}`} onClick={() => setOpen(true)} sx={{ width: size, flexShrink: 0, borderRadius: 1.5 }}><ExerciseImage media={media} /></ButtonBase>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        {open && <HowTo media={media} name={name} onClose={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

function HowTo({ media, name, onClose }: { media: string; name: string; onClose: () => void }) {
  const info = useExercises().find((e) => e.id === media);
  return (
    <>
      <DialogTitle sx={{ pb: 1 }}>{name}</DialogTitle>
      <DialogContent>
        <ExerciseImage media={media} alt={info?.name ?? name} sx={{ mb: 2 }} />
        {info && (
          <Box sx={{ typography: 'body2' }}>
            {info.name.toLowerCase() !== name.trim().toLowerCase() && <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>En la imagen: {info.name}</Typography>}
            <Box component="ol" sx={{ m: 0, pl: 2.5, '& li': { mb: 0.5 } }}>{info.steps.map((text) => <li key={text}>{text}</li>)}</Box>
            {!!info.tips.length && (
              <>
                <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>Consejos</Typography>
                <Box component="ul" sx={{ m: 0, pl: 2.5, listStyle: 'disc', '& li': { mb: 0.5 } }}>{info.tips.map((text) => <li key={text}>{text}</li>)}</Box>
              </>
            )}
          </Box>
        )}
        <Box sx={{ mt: 2 }}><Credit /></Box>
      </DialogContent>
      <DialogActions><Button variant="outlined" color="inherit" onClick={onClose}>Cerrar</Button></DialogActions>
    </>
  );
}

// ----------------------------------------------------------------------

const MAX_RESULTS = 48;

type PickerProps = { name: string; media?: string; onPick: (info: ExerciseInfo) => void };

/** Imagen del ejercicio en el editor: al pulsarla se busca otra */
export function ExercisePicker({ name, media, onPick }: PickerProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonBase
        aria-label={`${media ? 'Cambiar' : 'Elegir'} la imagen de ${name}`}
        onClick={() => setOpen(true)}
        sx={{ gap: 0.5, width: 96, height: 96, flexShrink: 0, overflow: 'hidden', borderRadius: 1.5, typography: 'caption', color: 'text.secondary', flexDirection: 'column', bgcolor: 'background.paper', border: (theme) => `1px dashed ${theme.vars.palette.divider}` }}
      >
        {media ? <ExerciseImage media={media} /> : <><Iconify icon="solar:gallery-wide-bold" />Elegir imagen</>}
      </ButtonBase>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
        {open && <PickerForm media={media} onClose={() => setOpen(false)} onPick={(info) => { onPick(info); setOpen(false); }} />}
      </Dialog>
    </>
  );
}

function PickerForm({ media, onPick, onClose }: Omit<PickerProps, 'name'> & { onClose: () => void }) {
  const list = useExercises();
  const [text, setText] = useState('');
  const names = new Set(searchNames(list.map((e) => `${e.name} ${e.muscle}`), text));
  const found = list.filter((e) => names.has(`${e.name} ${e.muscle}`));
  return (
    <>
      <DialogTitle>Elegir ejercicio</DialogTitle>
      <Box sx={{ px: 3, pb: 2 }}>
        <TextField fullWidth autoFocus label="Buscar por nombre o músculo" value={text} onChange={(e) => setText(e.target.value)} helperText={list.length ? `${found.length} ${found.length === 1 ? 'ejercicio' : 'ejercicios'}${found.length > MAX_RESULTS ? `. Se ven los ${MAX_RESULTS} primeros: escribe algo más.` : ''}` : 'Cargando…'} />
      </Box>
      <DialogContent>
        <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))' }}>
          {found.slice(0, MAX_RESULTS).map((e) => (
            <ButtonBase key={e.id} onClick={() => onPick(e)} aria-pressed={e.id === media} sx={{ p: 1, gap: 1, borderRadius: 1.5, textAlign: 'center', flexDirection: 'column', justifyContent: 'flex-start', '&:hover, &[aria-pressed=true]': { bgcolor: 'action.selected' } }}>
              <ExerciseImage media={e.id} />
              <Typography variant="caption">{e.name}</Typography>
            </ButtonBase>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between' }}>
        <Credit />
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
      </DialogActions>
    </>
  );
}
