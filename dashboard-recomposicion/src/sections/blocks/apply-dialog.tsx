'use client';

import type { BlockTemplate } from 'src/types/plan';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useCoach } from 'src/store/coach-context';
import { isTracked, logChanges } from 'src/lib/coach';
import { named, GROUPS, createDiet } from 'src/lib/plan';
import { hasBlock, applyBlock, blockFoods } from 'src/lib/blocks';
import { DietProvider, ProgressProvider } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';

import { AllergyNote, useAvoidCheck } from '../foods/allergens';

type Props = { open: boolean; clientId?: string; template?: BlockTemplate; onApplied?: (blockId: string) => void; onClose: () => void };

/** Copiar una plantilla de bloque a un cliente: se puede partir del cliente o de la plantilla */
export function ApplyBlockDialog({ open, onClose, ...other }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && <ApplyForm onClose={onClose} {...other} />}
    </Dialog>
  );
}

function ApplyForm({ clientId: fixedClient, template: fixedTemplate, onApplied, onClose }: Omit<Props, 'open'>) {
  const { state, updateClient } = useCoach();
  const [clientId, setClientId] = useState(fixedClient ?? '');
  const client = state.clients.filter(isTracked).find((c) => c.id === clientId);
  const diet = client && createDiet(client.state.diet);
  const templates = state.blocks.map(named);
  const taken = (t: BlockTemplate) => !!diet && hasBlock(diet.blocks, t);
  const [templateId, setTemplateId] = useState(fixedTemplate?.id ?? templates.find((b) => !taken(b))?.id ?? '');
  const template = templates.find((b) => b.id === templateId);
  const repeated = !!template && taken(template);

  // Con los alimentos que tendrá: los suyos mandan sobre los generales
  const merged = useMemo(() => createDiet({ foods: { ...state.foods, ...diet?.foods } }), [state.foods, diet?.foods]);
  const { blocked, notice } = useAvoidCheck({ diet: merged, avoid: client?.avoid, foods: template && !repeated ? blockFoods(template) : [] });

  const handleApply = () => {
    if (!client || !template || !diet) return;
    const custom = applyBlock(client.state.diet ?? {}, diet, template, state.foods);
    updateClient(client.id, (c) => (isTracked(c) ? logChanges(c, { ...c.state, diet: custom }) : c));
    toast.success(`${template.name} añadido a ${client.name}`);
    onApplied?.(custom.blocks!.at(-1)!.id);
    onClose();
  };

  return (
    <>
      <DialogTitle>Añadir comida</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {notice}
          {!fixedClient && (
            <TextField select label="Cliente" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              {state.clients.filter(isTracked).map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
            </TextField>
          )}
          <TextField select label="Plantilla" value={templateId} disabled={!!fixedTemplate} onChange={(e) => setTemplateId(e.target.value)}>
            {templates.map((b) => <MenuItem key={b.id} value={b.id} disabled={taken(b)}>{`${b.name} · ${b.when}${taken(b) ? ' (ya lo tiene)' : ''}`}</MenuItem>)}
          </TextField>
          {fixedClient && !template && <Alert severity="info">Ya tiene todas tus plantillas. Crea otra en Comidas o añade una desde cero.</Alert>}
          {template && (
            <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: 'background.neutral' }}>
              <Typography variant="subtitle2">{template.when}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {template.groups.map((g) => `${GROUPS[g.type].label} (${g.options.length})`).join(', ')}. {template.dishes.length} {template.dishes.length === 1 ? 'plato' : 'platos'}.
              </Typography>
            </Box>
          )}
          {client && template && (repeated ? (
            <Alert severity="warning">{client.name} ya tiene esta comida. Para darle una variante, duplica antes la plantilla.</Alert>
          ) : (
            <>
              <ProgressProvider client={client}>
                <DietProvider value={merged}><AllergyNote foods={blockFoods(template)} /></DietProvider>
              </ProgressProvider>
              <Alert severity="info">
                Es una copia: lo que cambies en ella no toca la plantilla. {template.fixed ? 'Sus cantidades son siempre las mismas.' : 'Las cantidades se ajustan a su objetivo.'}
              </Alert>
            </>
          ))}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!client || !template || repeated || blocked} onClick={handleApply}>Añadir</Button>
      </DialogActions>
    </>
  );
}
