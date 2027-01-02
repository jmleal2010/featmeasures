'use client';

import type { BlockTemplate } from 'src/types/plan';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { MissingNote } from '../common/ui';

type FieldsProps = { block: BlockTemplate; onChange: (block: BlockTemplate) => void; withKind?: boolean; withDescription?: boolean };

export const blockNamed = (block: BlockTemplate) => !!block.name.trim() && !!block.when.trim();

/** Nombre, momento y tipo de un bloque */
export function BlockFields({ block, onChange, withKind, withDescription }: FieldsProps) {
  return (
    <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: withDescription ? '1fr 1fr' : '1fr' } }}>
      <TextField label="Nombre" value={block.name} onChange={(e) => onChange({ ...block, name: e.target.value })} slotProps={{ htmlInput: { maxLength: 40 } }} />
      <TextField label="Cuándo se come" value={block.when} onChange={(e) => onChange({ ...block, when: e.target.value })} slotProps={{ htmlInput: { maxLength: 60 } }} />
      {withKind && (
        <TextField
          select
          label="Cantidades"
          value={block.fixed ? 'fixed' : 'main'}
          onChange={(e) => onChange({ ...block, fixed: e.target.value === 'fixed' })}
          helperText={block.fixed ? 'Para extras entre horas.' : 'Para desayuno, comida o cena.'}
        >
          <MenuItem value="main">Se ajustan a cada cliente</MenuItem>
          <MenuItem value="fixed">Siempre las mismas</MenuItem>
        </TextField>
      )}
      {withDescription && (
        <TextField label="Descripción (opcional)" value={block.description ?? ''} onChange={(e) => onChange({ ...block, description: e.target.value })} slotProps={{ htmlInput: { maxLength: 300 } }} />
      )}
    </Box>
  );
}

type Props = { block: BlockTemplate | null; title: string; withKind: boolean; onSave: (block: BlockTemplate) => void; onClose: () => void };

export function BlockDialog({ block, ...other }: Props) {
  return (
    <Dialog open={!!block} onClose={other.onClose} fullWidth maxWidth="sm">
      {block && <BlockForm block={block} {...other} />}
    </Dialog>
  );
}

function BlockForm({ block, title, withKind, onSave, onClose }: Props & { block: BlockTemplate }) {
  const [draft, setDraft] = useState(block);
  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}><MissingNote text={!blockNamed(draft) && 'pon el nombre y cuándo se come'} /><BlockFields block={draft} onChange={setDraft} withKind={withKind} /></Box></DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!blockNamed(draft)} onClick={() => { onSave({ ...draft, name: draft.name.trim(), when: draft.when.trim() }); onClose(); }}>Guardar</Button>
      </DialogActions>
    </>
  );
}
