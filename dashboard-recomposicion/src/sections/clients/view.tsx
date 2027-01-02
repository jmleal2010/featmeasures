'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { useCoach } from 'src/store/coach-context';
import { NO_PLAN, isActive, checkStatus } from 'src/lib/coach';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { Page } from '../common/ui';
import { ClientTable } from './client-table';
import { useClientPanel } from './client-panel';
import { ClientFormDialog } from './client-form';

// ----------------------------------------------------------------------

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function ClientsView() {
  const { state } = useCoach();
  const openClient = useClientPanel();
  const [tab, setTab] = useState(useSearchParams().get('estado') === 'pendientes' ? 'pending' : 'all');
  const [query, setQuery] = useState('');
  const [plan, setPlan] = useState('all');
  const [creating, setCreating] = useState(false);

  const groups = {
    all: state.clients,
    active: state.clients.filter((c) => c.status === 'active'),
    late: state.clients.filter((c) => isActive(c) && checkStatus(c).days < 0),
    pending: state.clients.filter((c) => c.status === 'pending'),
    paused: state.clients.filter((c) => c.status === 'paused'),
  };
  const tabs = [
    { value: 'all', label: 'Todos', color: 'default' },
    { value: 'active', label: 'Activos', color: 'success' },
    { value: 'pending', label: 'Pendientes', color: 'warning' },
    { value: 'late', label: 'Medición atrasada', color: 'error' },
    { value: 'paused', label: 'En pausa', color: 'default' },
  ] as const;

  const visible = groups[tab as keyof typeof groups].filter(
    (c) =>
      (plan === 'all' || (c.plan?.planId ?? c.interest?.planId ?? '') === plan) &&
      plain(`${c.name} ${c.email} ${c.phone}`).includes(plain(query.trim()))
  );

  return (
    <Page
      title="Clientes"
      description="Pulsa un cliente para abrir su ficha. Pulsa su estado para cambiarlo: solo los activos cuentan en facturación."
      action={<Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setCreating(true)}>Nuevo cliente</Button>}
    >
      <ClientTable
        clients={visible}
        emptyText="Ningún cliente coincide"
        toolbar={
          <>
            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile aria-label="Estado" sx={{ px: 2.5, borderBottom: 1, borderColor: 'divider' }}>
              {tabs.map((t) => (
                <Tab key={t.value} value={t.value} label={t.label} iconPosition="end" icon={<Label color={t.color} variant={t.value === tab ? 'filled' : 'soft'}>{groups[t.value].length}</Label>} />
              ))}
            </Tabs>
            <Box sx={{ p: 2.5, gap: 2, display: 'flex', flexDirection: { xs: 'column', sm: 'row' } }}>
              <TextField select label="Plan" value={plan} onChange={(e) => setPlan(e.target.value)} sx={{ minWidth: { sm: 200 } }}>
                <MenuItem value="all">Todos</MenuItem>
                {state.plans.map((p) => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
                <MenuItem value="">{NO_PLAN}</MenuItem>
              </TextField>
              <TextField
                fullWidth
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, correo o teléfono"
                slotProps={{
                  htmlInput: { 'aria-label': 'Buscar cliente' },
                  input: { startAdornment: <InputAdornment position="start"><Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} /></InputAdornment> },
                }}
              />
            </Box>
          </>
        }
      />
      <ClientFormDialog open={creating} onClose={() => setCreating(false)} onCreated={openClient} />
    </Page>
  );
}
