'use client';

import type { Plan, Recurrence } from 'src/types/coach';

import { z } from 'zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { fCurrency } from 'src/utils/format-number';

import { useCoach } from 'src/store/coach-context';
import { newId, RECURRENCE, weeksLabel, subscribers, planHolders } from 'src/lib/coach';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page } from '../common/ui';
import { AssignDialog } from './assign-dialog';
import { AccentShape } from '../common/widgets';
import { BillingTabs } from '../billing/billing-tabs';

// ----------------------------------------------------------------------

/** Packs que se venden, con la estructura de PricingCard de Minimals */
export function PlansView() {
  const { state, update } = useCoach();
  const [editing, setEditing] = useState<Plan | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Plan | null>(null);
  const [assigning, setAssigning] = useState<Plan | null>(null);
  const holders = deleting ? planHolders(state, deleting) : [];

  return (
    <Page
      title="Tarifas"
      description="Los packs que vendes, con su precio y lo que incluyen. Lo demás se ajusta luego en la ficha de cada cliente."
      action={<Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing('new')}>Nuevo plan</Button>}
    >
      <BillingTabs />
      <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: 'repeat(3, 1fr)' } }}>
        {state.plans.map((p) => {
          const count = subscribers(state, p).length;
          return (
            <Card key={p.id} sx={{ p: 4, gap: 3, display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ zIndex: 1, display: 'flex', alignItems: 'center' }}>
                <Label color={p.color}>{count === 1 ? '1 cliente activo' : `${count} clientes activos`}</Label>
                <Box sx={{ flexGrow: 1 }} />
                <IconButton aria-label={`Editar ${p.name}`} onClick={() => setEditing(p)}><Iconify icon="solar:pen-bold" /></IconButton>
                <IconButton aria-label={`Borrar ${p.name}`} color="error" onClick={() => setDeleting(p)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton>
              </Box>
              <div>
                <Typography variant="h4" component="h2">{p.name}</Typography>
                <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>{p.description}</Typography>
              </div>
              <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline' }}>
                <Typography variant="h2" component="p">{fCurrency(p.price)}</Typography>
                <Typography variant="body2" sx={{ color: 'text.disabled' }}>{RECURRENCE[p.recurrence].toLowerCase()} · {weeksLabel(p.weeks)}</Typography>
              </Box>
              <Divider sx={{ borderStyle: 'dashed' }} />
              <Box component="ul" sx={{ p: 0, m: 0, gap: 2, flexGrow: 1, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
                {p.features.map((f) => (
                  <Box component="li" key={f} sx={{ gap: 1, display: 'flex', typography: 'body2' }}>
                    <Iconify icon="eva:checkmark-fill" width={16} sx={{ mt: 0.375, flexShrink: 0, color: `${p.color}.main` }} />{f}
                  </Box>
                ))}
              </Box>
              <Button fullWidth size="large" variant="contained" color="inherit" onClick={() => setAssigning(p)}>Asignar a un cliente</Button>
              <AccentShape color={p.color} />
            </Card>
          );
        })}
      </Box>

      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        {editing && <PlanForm plan={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      </Dialog>
      <AssignDialog open={!!assigning} plan={assigning ?? undefined} onClose={() => setAssigning(null)} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Borrar plan"
        content={
          holders.length
            ? `No se puede borrar mientras lo tenga alguien: ${holders.map((c) => c.name).join(', ')}.`
            : `Se borrará ${deleting?.name}. Los cobros ya hechos se conservan.`
        }
        action={
          <Button
            variant="contained"
            color="error"
            disabled={holders.length > 0}
            onClick={() => {
              update((prev) => ({ ...prev, plans: prev.plans.filter((p) => p.id !== deleting?.id) }));
              setDeleting(null);
              toast.success('Plan borrado');
            }}
          >
            Borrar
          </Button>
        }
      />
    </Page>
  );
}

// ----------------------------------------------------------------------

const COLORS = { info: 'Azul', primary: 'Verde', warning: 'Amarillo', secondary: 'Morado', error: 'Rojo', success: 'Verde claro' };

const schema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre').max(40, 'Máximo 40 caracteres'),
  description: z.string().max(200, 'Máximo 200 caracteres'),
  price: z.number({ error: 'Rellena este campo' }).min(0, 'Mínimo 0').max(20000, 'Máximo 20.000'),
  weeks: z.number({ error: 'Rellena este campo' }).int('Sin decimales').min(1, 'Mínimo 1').max(104, 'Máximo 104'),
  recurrence: z.coerce.number().transform((v) => v as Recurrence),
  color: z.enum(['primary', 'secondary', 'info', 'success', 'warning', 'error']),
  features: z.string().max(1500, 'Máximo 1.500 caracteres'),
});
type Output = z.output<typeof schema>;
type Input = Omit<Output, 'price'> & { price: number | null };

function PlanForm({ plan, onClose }: { plan?: Plan; onClose: () => void }) {
  const { state, update } = useCoach();
  const methods = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema) as any,
    defaultValues: plan
      ? { ...plan, features: plan.features.join('\n') }
      : { name: '', description: '', price: null, weeks: 12, recurrence: 0, color: 'secondary', features: '' },
  });
  const onSubmit = methods.handleSubmit((data) => {
    const item: Plan = { ...data, id: plan?.id ?? newId(), features: [...new Set(data.features.split('\n').map((f) => f.trim()).filter(Boolean))] };
    update((prev) => ({ ...prev, plans: plan ? prev.plans.map((p) => (p.id === item.id ? item : p)) : [...prev.plans, item] }));
    toast.success(plan ? 'Plan guardado' : 'Plan creado');
    onClose();
  });
  const holders = plan ? planHolders(state, plan).length : 0;
  return (
    <Form methods={methods} onSubmit={onSubmit}>
      <DialogTitle>{plan ? 'Editar plan' : 'Nuevo plan'}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.Text name="name" label="Nombre" />
          <Field.Text name="description" label="Descripción" />
          <Field.Text name="features" label="Qué incluye" multiline minRows={4} helperText="Una característica por línea" />
          <Box sx={{ gap: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <div>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Precio</Typography>
              <Field.NumberInput name="price" label="Precio" captionText="€" min={0} max={20000} step={5} />
            </div>
            <div>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Duración</Typography>
              <Field.NumberInput name="weeks" label="Duración" captionText="semanas" min={1} max={104} step={1} />
            </div>
            <Field.Select name="recurrence" label="Recurrencia" helperText="No se anota sola: Facturación te dice cuándo toca y lo anotas tú">
              {Object.entries(RECURRENCE).map(([value, label]) => <MenuItem key={value} value={Number(value)}>{label}</MenuItem>)}
            </Field.Select>
            <Field.Select name="color" label="Color" helperText="El de sus clientes en el calendario">
              {Object.entries(COLORS).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                  <Box component="span" sx={{ mr: 1, width: 12, height: 12, borderRadius: '50%', display: 'inline-block', bgcolor: `${value}.main` }} />
                  {label}
                </MenuItem>
              ))}
            </Field.Select>
          </Box>
          {holders > 0 && <Typography variant="body2" sx={{ color: 'text.secondary' }}>Quien ya lo tiene conserva el precio y la duración con los que lo contrató.</Typography>}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained">Guardar</Button>
      </DialogActions>
    </Form>
  );
}
