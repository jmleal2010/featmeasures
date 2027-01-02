'use client';

import type { Routine } from 'src/types/routine';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import FormControlLabel from '@mui/material/FormControlLabel';

import { trainingDaysOf } from 'src/lib/plan';
import { PHASE_NAMES } from 'src/lib/projection';
import { useCoach } from 'src/store/coach-context';
import { isTracked, logChanges } from 'src/lib/coach';
import { byPhase, saveRoutine, sessionsLabel, importTemplate } from 'src/lib/routine';

import { toast } from 'src/components/snackbar';

import { ClientsField } from '../common/clients-field';
import { ALL_PHASES, PhaseLabel, sessionNames } from './parts';

type Props = { open: boolean; clientId?: string; template?: Routine; onClose: () => void };

/** Copiar una plantilla a un cliente: se puede partir del cliente o de la plantilla */
export function ImportDialog({ open, onClose, ...other }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && <ImportForm onClose={onClose} {...other} />}
    </Dialog>
  );
}

function ImportForm({ clientId: fixedClient, template: fixedTemplate, onClose }: Omit<Props, 'open'>) {
  const { state, updateClient } = useCoach();
  const tracked = state.clients.filter(isTracked);
  const [ids, setIds] = useState(fixedClient ? [fixedClient] : []);
  const clients = tracked.filter((c) => ids.includes(c.id));
  const client = clients.length === 1 ? clients[0] : undefined;
  const templates = client ? [...state.routines].sort(byPhase(client.state.phase)) : state.routines;
  const [templateId, setTemplateId] = useState(fixedTemplate?.id ?? templates[0]?.id ?? '');
  const [use, setUse] = useState(true);
  const template = state.routines.find((r) => r.id === templateId);
  const count = template?.sessions.length ?? 0;
  const otherPhase = clients.filter((c) => template?.phase && template.phase !== c.state.phase);
  const otherDays = clients.filter((c) => count !== trainingDaysOf(c.state).length);

  const handleImport = () => {
    if (!clients.length || !template) return;
    // Cada uno con su copia: cambiar la de uno no toca la de otro
    clients.forEach(({ id }) => updateClient(id, (c) => (isTracked(c) ? logChanges(c, saveRoutine(c.state, importTemplate(template), use)) : c)));
    const who = client ? client.name : `${clients.length} clientes`;
    toast.success(use ? `${who} ${client ? 'sigue' : 'siguen'} ahora ${template.name}` : `${template.name} importada`);
    onClose();
  };

  return (
    <>
      <DialogTitle>Importar plantilla</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          {!fixedClient && (
            <ClientsField clients={tracked} value={clients} onChange={setIds} />
          )}
          <TextField select label="Plantilla" value={templateId} disabled={!!fixedTemplate} onChange={(e) => setTemplateId(e.target.value)}>
            {templates.map((r) => <MenuItem key={r.id} value={r.id}>{`${r.name} · ${r.phase ? PHASE_NAMES[r.phase] : ALL_PHASES}`}</MenuItem>)}
          </TextField>
          {template && (
            <Box sx={{ p: 2, gap: 1, display: 'flex', borderRadius: 1.5, alignItems: 'flex-start', flexDirection: 'column', bgcolor: 'background.neutral' }}>
              <PhaseLabel phase={template.phase} />
              <Typography variant="subtitle2">{sessionsLabel(count)} por semana</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{sessionNames(template)}</Typography>
            </Box>
          )}
          <FormControlLabel label="Usarla desde ahora" control={<Switch checked={use} onChange={(e) => setUse(e.target.checked)} />} />
          {template && use && otherPhase.length > 0 && (
            <Alert severity="warning">Esta plantilla es para {PHASE_NAMES[template.phase!].toLowerCase()} y no es la fase de {otherPhase.map((c) => `${c.name} (${PHASE_NAMES[c.state.phase].toLowerCase()})`).join(', ')}.</Alert>
          )}
          <Alert severity="info">
            Es una copia: lo que cambies en ella no toca la plantilla.
            {template && use && otherDays.length > 0 && ` ${otherDays.map((c) => c.name).join(', ')}: ${otherDays.length === 1 ? 'pasará' : 'pasarán'} a entrenar ${count} ${count === 1 ? 'día' : 'días'} por semana y el menú se ajusta a esos días.`}
          </Alert>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!clients.length || !template} onClick={handleImport}>Importar</Button>
      </DialogActions>
    </>
  );
}
