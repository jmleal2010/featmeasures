'use client';

import type { Plan, Client } from 'src/types/coach';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import FormControlLabel from '@mui/material/FormControlLabel';

import { fCurrency } from 'src/utils/format-number';

import { useCoach } from 'src/store/coach-context';
import { todayISO, isTracked, RECURRENCE, weeksLabel, chargeDates, contractPlan } from 'src/lib/coach';

import { toast } from 'src/components/snackbar';

type Props = { open: boolean; client?: Client; plan?: Plan; onClose: () => void };

/** Contratar un plan: se puede partir del cliente o del plan */
export function AssignDialog({ open, onClose, ...other }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && <AssignForm onClose={onClose} {...other} />}
    </Dialog>
  );
}

function AssignForm({ client, plan, onClose }: Omit<Props, 'open'>) {
  const { state, update } = useCoach();
  const [clientId, setClientId] = useState(client?.id ?? '');
  const [planId, setPlanId] = useState(plan?.id ?? '');
  const [start, setStart] = useState<string | null>(todayISO());
  const [paid, setPaid] = useState(false);

  const target = state.clients.find((c) => c.id === clientId);
  const chosen = state.plans.find((p) => p.id === planId);

  const later = chosen && chosen.price > 0 && start ? chargeDates({ ...chosen, start }).length : 0;

  const handleSave = () => {
    if (!target || !chosen || !start) return;
    update((prev) => contractPlan(prev, target.id, chosen, start, paid));
    toast.success(`${target.name} tiene el plan ${chosen.name}`);
    onClose();
  };

  return (
    <>
      <DialogTitle>Contratar plan</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <TextField select label="Cliente" value={clientId} disabled={!!client} onChange={(e) => setClientId(e.target.value)}>
            {state.clients.filter(isTracked).map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
          </TextField>
          <TextField select label="Plan" value={planId} disabled={!!plan} onChange={(e) => setPlanId(e.target.value)}>
            {state.plans.map((p) => <MenuItem key={p.id} value={p.id}>{`${p.name} · ${fCurrency(p.price)}`}</MenuItem>)}
          </TextField>
          <DatePicker label="Empieza" value={start ? dayjs(start) : null} onChange={(value) => setStart(value?.isValid() ? value.format('YYYY-MM-DD') : null)} />
          <FormControlLabel label="Ya está pagado" control={<Switch checked={paid} onChange={(e) => setPaid(e.target.checked)} />} />
          {chosen && (
            <Alert severity="info">
              {later > 0 ? `Dura ${weeksLabel(chosen.weeks)}. Se anota ahora el primer cobro, de ${fCurrency(chosen.price)}. Quedará${later === 1 ? '' : 'n'} ${later} más (${RECURRENCE[chosen.recurrence].toLowerCase()}): lo${later === 1 ? '' : 's'} anotas tú en Facturación cuando toque${later === 1 ? '' : 'n'}.` : chosen.price > 0 ? `Se anota un solo cobro de ${fCurrency(chosen.price)} por ${weeksLabel(chosen.weeks)}.` : `Dura ${weeksLabel(chosen.weeks)} y no tiene coste.`}
              {target?.status === 'pending' && ` ${target.name} pasa a estar activo.`}
              {target?.plan && ` Sustituye a su plan ${target.plan.name}.`}
            </Alert>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!target || !chosen || !start} onClick={handleSave}>Contratar</Button>
      </DialogActions>
    </>
  );
}
