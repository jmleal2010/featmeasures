'use client';

// Ventana lateral del cliente, con la misma estructura que MemberPanel de fitconnect-backoffice.

import type { Client, TrackedClient } from 'src/types/coach';

import { useState, useContext, useCallback, createContext } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { fCurrency } from 'src/utils/format-number';

import { canSee } from 'src/lib/roles';
import { trainingDaysOf } from 'src/lib/plan';
import { activeRoutine } from 'src/lib/routine';
import { useCoach } from 'src/store/coach-context';
import { num, fDate, signed } from 'src/lib/format';
import { point, PHASE_NAMES } from 'src/lib/projection';
import { useProgress, ProgressProvider } from 'src/store/progress-context';
import {
  NO_PLAN,
  WEEKDAYS,
  isTracked,
  eventWhen,
  RECURRENCE,
  weeksLabel,
  sumPayments,
  checkStatus,
  EVENT_TYPES,
  planPayment,
  planProgress,
  upcomingEvents,
} from 'src/lib/coach';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAccess } from 'src/auth/session';

import { StatusMenu } from './status-menu';
import { MacroDonut } from '../common/widgets';
import { PendingClient } from './pending-client';
import { ClientFormDialog } from './client-form';
import { DataTable } from '../common/data-table';
import { LineChart } from '../common/line-chart';
import { BodyKpis } from '../progress/body-kpis';
import { HabitsCard } from '../habits/habits-card';
import { TodayMealsCard } from '../overview/today';
import { DeleteClientButton } from './delete-client';
import { PayButton } from '../billing/payment-table';
import { ClientTimeline } from '../history/timeline';
import { AssignDialog } from '../plans/assign-dialog';
import { DecisionCard } from '../common/decision-card';
import { WeightChart } from '../progress/weight-chart';
import { EventDialog } from '../calendar/event-dialog';
import { BadgeSections } from '../badges/badge-sections';
import { IntakeCard } from '../client-files/intake-card';
import { ClientFilesTable } from '../client-files/files-table';
import { MeasurementDialog } from '../common/measurement-dialog';
import { Fact, PlanLabel, ClientAvatar, PaymentLabel } from './parts';

// ----------------------------------------------------------------------

const TABS = [
  { value: 'summary', label: 'Resumen' },
  { value: 'progress', label: 'Progreso' },
  { value: 'badges', label: 'Insignias' },
  { value: 'plan', label: 'Plan' },
  { value: 'food', label: 'Comida' },
  { value: 'events', label: 'Citas' },
  { value: 'history', label: 'Historial' },
] as const;

type TabValue = (typeof TABS)[number]['value'];

const PanelContext = createContext<(id: string, tab?: TabValue) => void>(() => {});
export const useClientPanel = () => useContext(PanelContext);

/** Permite abrir la ventana del cliente desde cualquier pantalla */
export function ClientPanelProvider({ children }: { children: React.ReactNode }) {
  const { state } = useCoach();
  const [id, setId] = useState<string | null>(null);
  const [tab, setTab] = useState<TabValue>('summary');
  const open = useCallback((clientId: string, initial: TabValue = 'summary') => {
    setId(clientId);
    setTab(initial);
  }, []);
  const close = useCallback(() => setId(null), []);
  const client = state.clients.find((c) => c.id === id);

  return (
    <PanelContext.Provider value={open}>
      {children}
      <Drawer anchor="right" open={!!client} onClose={close} slotProps={{ paper: { sx: { width: { xs: 1, sm: 640 } } } }}>
        {client && (
          <PanelContent key={client.id} client={client} tab={tab} onTab={setTab} onClose={close} />
        )}
      </Drawer>
    </PanelContext.Provider>
  );
}

// ----------------------------------------------------------------------

type ContentProps = { client: Client; tab: TabValue; onTab: (tab: TabValue) => void; onClose: () => void };

function PanelContent({ client, tab, onTab, onClose }: ContentProps) {
  const { food } = useAccess();
  const [editing, setEditing] = useState(false);
  return (
    <>
      <Box sx={{ px: { xs: 2, sm: 4 }, pt: 3, gap: 2, display: 'flex', alignItems: 'center' }}>
        <ClientAvatar client={client} sx={{ width: 48, height: 48 }} />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h6" component="h2" noWrap>{client.name}</Typography>
          <Box sx={{ mt: 0.5, gap: 0.75, display: 'flex', flexWrap: 'wrap' }}>
            <PlanLabel client={client} />
            <StatusMenu client={client} />
          </Box>
        </Box>
        <Tooltip title="Editar">
          <IconButton aria-label="Editar cliente" onClick={() => setEditing(true)}><Iconify icon="solar:pen-bold" /></IconButton>
        </Tooltip>
        <IconButton aria-label="Cerrar" onClick={onClose}><Iconify icon="mingcute:close-line" /></IconButton>
      </Box>

      {isTracked(client) ? (
        <ProgressProvider client={client}>
      <Tabs value={tab} onChange={(_, value) => onTab(value)} variant="scrollable" allowScrollButtonsMobile aria-label="Datos del cliente" sx={{ px: { sm: 4 }, mt: 1, flexShrink: 0, borderBottom: 1, borderColor: 'divider' }}>
        {TABS.map((t) => <Tab key={t.value} value={t.value} label={t.value === 'food' && !food ? 'Entreno' : t.label} />)}
      </Tabs>

      <Box sx={{ flex: '1 1 auto', overflowY: 'auto', px: { xs: 2, sm: 4 }, py: 3 }}>
        {tab === 'summary' && <SummaryTab client={client} onTab={onTab} onClose={onClose} />}
        {tab === 'progress' && <ProgressTab />}
        {tab === 'badges' && (
          <Stack spacing={3}>
            <HabitsCard />
            <BadgeSections compact />
          </Stack>
        )}
        {tab === 'plan' && <PlanTab client={client} />}
        {tab === 'food' && <FoodTab client={client} onClose={onClose} />}
        {tab === 'events' && <EventsTab client={client} />}
        {tab === 'history' && <ClientTimeline />}
      </Box>
        </ProgressProvider>
      ) : (
        <Box sx={{ flex: '1 1 auto', overflowY: 'auto', px: { xs: 2, sm: 4 }, py: 3 }}><PendingClient client={client} onDeleted={onClose} /></Box>
      )}

      <Box sx={{ px: { xs: 2, sm: 4 }, py: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button fullWidth size="large" color="inherit" variant="contained" component={RouterLink} href={paths.client(client.id).root} onClick={onClose} endIcon={<Iconify icon="eva:arrow-ios-forward-fill" />}>
          Ver todo
        </Button>
      </Box>
      <ClientFormDialog open={editing} client={client} onClose={() => setEditing(false)} />
    </>
  );
}

// ----------------------------------------------------------------------

function SummaryTab({ client, onTab, onClose }: { client: TrackedClient; onTab: (tab: TabValue) => void; onClose: () => void }) {
  const { state: coach } = useCoach();
  const { latest } = useProgress();
  const [measuring, setMeasuring] = useState(false);
  const check = checkStatus(client);
  const next = upcomingEvents(coach).find((e) => e.clientId === client.id);
  const debt = sumPayments(coach.payments.filter((p) => p.clientId === client.id && !p.paidAt));

  return (
    <Stack spacing={3}>
      {debt > 0 && (
        <Alert severity="warning" action={planPayment(coach, client)?.paidAt === null ? <Button color="inherit" size="small" onClick={() => onTab('plan')}>Ver plan</Button> : <Button color="inherit" size="small" component={RouterLink} href={paths.dashboard.billing} onClick={onClose}>Ver cobros</Button>}>
          Tiene {fCurrency(debt)} sin cobrar.
        </Alert>
      )}
      <Card>
        <CardHeader
          title="Última medición"
          subheader={fDate(latest.date)}
          action={<Button size="small" variant="soft" color="primary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setMeasuring(true)}>Medición</Button>}
        />
        <Stack spacing={1.5} sx={{ p: 3 }}>
          <Fact label="Próximo control">{fDate(check.date)} <Label color={check.color} sx={{ ml: 1 }}>{check.label}</Label></Fact>
          <Fact label="Plan actual">{client.plan?.name ?? NO_PLAN}</Fact>
          <Fact label="Fase">{PHASE_NAMES[client.state.phase]}</Fact>
          <Fact label="Próxima cita">{next ? `${next.title}, ${eventWhen(next)}` : 'Ninguna'}</Fact>
        </Stack>
      </Card>
      <BodyKpis compact />
      <DecisionCard />
      <Card>
        <CardHeader title="Ficha" />
        <Stack spacing={1.5} sx={{ p: 3 }}>
          <Fact label="Cliente desde">{fDate(client.createdAt)}</Fact>
          <Fact label="Datos">{`${client.state.profile.sex === 'h' ? 'Hombre' : 'Mujer'}, ${client.state.profile.age} años, ${client.state.profile.height} cm`}</Fact>
          <Fact label="Correo">{client.email || '—'}</Fact>
          <Fact label="Teléfono">{client.phone || '—'}</Fact>
          <Fact label="Objetivo">{client.goal || '—'}</Fact>
          <Fact label="Notas">{client.notes || '—'}</Fact>
        </Stack>
      </Card>
      <IntakeCard client={client} />
      <ClientFilesTable client={client} />
      <DeleteClientButton client={client} onDeleted={onClose} />
      <MeasurementDialog open={measuring} onClose={() => setMeasuring(false)} />
    </Stack>
  );
}

function ProgressTab() {
  const { history } = useProgress();
  const [open, setOpen] = useState(false);
  const lean = history.flatMap((m) => (m.lean === null ? [] : [point(m.date, m.lean)]));
  const lifts = (['squat', 'bench'] as const)
    .map((key) => ({ name: key === 'squat' ? 'Sentadilla' : 'Press banca', data: history.flatMap((m) => (m[key] ? [point(m.date, m[key])] : [])) }))
    .filter((s) => s.data.length);

  return (
    <Stack spacing={3}>
      <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setOpen(true)} sx={{ alignSelf: 'flex-start' }}>Nueva medición</Button>
      <WeightChart />
      {lean.length > 0 && <LineChart title="Masa magra estimada" subheader="Puede fallar 3–4 puntos: mira la tendencia" unit="kg" color="secondary" markers={[true]} series={[{ name: 'Masa magra', data: lean }]} height={240} />}
      <LineChart title="Cintura" unit="cm" color="error" markers={[true]} series={[{ name: 'Cintura', data: history.map((m) => point(m.date, m.waist)) }]} height={240} />
      {lifts.length > 0 && <LineChart title="Fuerza" subheader="Marcas anotadas en cada medición" unit="kg" color="info" markers={[true, true]} series={lifts} height={240} />}
      <DataTable
        paginate
        title="Mediciones"
        minWidth={520}
        headCells={[
          { id: 'date', label: 'Fecha' },
          { id: 'weight', label: 'Peso', align: 'right' },
          { id: 'change', label: 'Cambio', align: 'right' },
          { id: 'waist', label: 'Cintura', align: 'right' },
          { id: 'fat', label: 'Grasa', align: 'right' },
        ]}
        rows={history
          .map((m, i) => (
            <TableRow hover key={m.date} sx={{ '& td': { whiteSpace: 'nowrap' } }}>
              <TableCell sx={{ typography: 'subtitle2' }}>{fDate(m.date)}</TableCell>
              <TableCell align="right">{num(m.weight, 1)} kg</TableCell>
              <TableCell align="right">{i ? `${signed(m.weight - history[i - 1].weight)} kg` : '—'}</TableCell>
              <TableCell align="right">{num(m.waist, 1)} cm</TableCell>
              <TableCell align="right">{m.fat === null ? '—' : `${num(m.fat, 1)} %`}</TableCell>
            </TableRow>
          ))
          .reverse()}
      />
      <MeasurementDialog open={open} onClose={() => setOpen(false)} />
    </Stack>
  );
}

/** El pack contratado: lo que incluye, cuánto queda y su último pago */
function PlanTab({ client }: { client: Client }) {
  const { state } = useCoach();
  const [open, setOpen] = useState(false);
  const progress = planProgress(client);
  const payment = planPayment(state, client);
  const pack = state.plans.find((p) => p.id === client.plan?.planId);

  return (
    <Stack spacing={3}>
      <Card>
        <CardHeader
          title={client.plan ? `Plan ${client.plan.name}` : 'No tiene ningún plan'}
          subheader={client.plan ? pack?.description : 'Elige uno para empezar'}
          action={<Button size="small" variant="soft" color="primary" onClick={() => setOpen(true)}>{client.plan ? 'Cambiar plan' : 'Contratar plan'}</Button>}
        />
        {client.plan && progress && (
          <Stack spacing={1.5} sx={{ p: 3 }}>
            <Box sx={{ mb: 1 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>{progress.finished ? 'Plan terminado' : `Semana ${progress.week} de ${client.plan.weeks}`}</Typography>
              <LinearProgress variant="determinate" color={progress.finished ? 'warning' : 'primary'} value={progress.percent} aria-label="Avance del plan" sx={{ height: 8 }} />
            </Box>
            <Fact label="Empezó">{fDate(client.plan.start)}</Fact>
            <Fact label="Termina">{fDate(progress.end)}</Fact>
            <Fact label="Duración">{weeksLabel(client.plan.weeks)}</Fact>
            <Fact label="Precio">{fCurrency(client.plan.price)} · {RECURRENCE[client.plan.recurrence].toLowerCase()}</Fact>
            {payment && <Fact label="Pago"><PaymentLabel payment={payment} /> <PayButton payment={payment} /></Fact>}
          </Stack>
        )}
      </Card>
      {!!pack?.features.length && (
        <Card>
          <CardHeader title="Qué incluye" />
          <Stack component="ul" spacing={2} sx={{ p: 3, m: 0, listStyle: 'none' }}>
            {pack.features.map((f) => (
              <Box component="li" key={f} sx={{ gap: 1, display: 'flex', typography: 'body2' }}>
                <Iconify icon="eva:checkmark-fill" width={16} sx={{ mt: 0.375, flexShrink: 0, color: `${pack.color}.main` }} />{f}
              </Box>
            ))}
          </Stack>
        </Card>
      )}
      <AssignDialog open={open} client={client} onClose={() => setOpen(false)} />
    </Stack>
  );
}

/** Lo que le toca y la entrada a todo lo que se puede organizar, según el perfil */
function FoodTab({ client, onClose }: { client: Client; onClose: () => void }) {
  const { state, target } = useProgress();
  const links = paths.client(client.id);
  const days = trainingDaysOf(state);
  const { role, food, training } = useAccess();

  return (
    <Stack spacing={3}>
      <Box sx={{ gap: 1.5, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        {[
          ['Menú semanal', links.plan],
          ['Bloques y platos', links.blocks],
          ['Alimentos', links.foods],
          ['Micronutrientes', links.micros],
          ['Rutina', links.routine],
          ['Objetivo y fases', links.goal],
          ['Calculadora', links.calculator],
          ['Archivos y copia', links.files],
          ['Datos personales', links.settings],
        ].filter(([, href]) => canSee(role, href)).map(([label, href]) => (
          <Button key={href} variant="outlined" color="inherit" component={RouterLink} href={href} onClick={onClose}>{label}</Button>
        ))}
      </Box>
      <Card>
        <CardHeader title={food ? 'Nutrición' : 'Entrenamiento'} />
        <Stack spacing={1.5} sx={{ p: 3 }}>
          <Fact label="Fase">{PHASE_NAMES[state.phase]}</Fact>
          {food && <Fact label="Calorías de media">{num(target.average)} kcal</Fact>}
          {food && state.adjustment !== 0 && <Fact label="Ajuste aplicado">{signed(state.adjustment, 0)} kcal</Fact>}
          <Fact label="Ritmo previsto">{signed(target.weeklyChange, 2)} kg por semana</Fact>
          {training && <Fact label="Rutina">{activeRoutine(state).name}</Fact>}
          <Fact label="Entrena">{days.map((d) => WEEKDAYS[d]).join(', ')}</Fact>
        </Stack>
      </Card>
      {food && <TodayMealsCard onNavigate={onClose} />}
      {food && <MacroDonut title="Macros" subheader="Día de entrenamiento" macros={target.training} />}
    </Stack>
  );
}

function EventsTab({ client }: { client: Client }) {
  const { state } = useCoach();
  const [editing, setEditing] = useState<string | null>(null); // '' es una cita nueva
  const events = state.events.filter((e) => e.clientId === client.id).sort((a, b) => b.start.localeCompare(a.start));
  const upcoming = new Set(upcomingEvents(state).map((e) => e.id));
  return (
    <>
      <DataTable
        title="Citas"
        emptyText="No tiene citas"
        action={<Button size="small" variant="soft" color="primary" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing('')}>Cita</Button>}
        headCells={[{ id: 'title', label: 'Cita' }, { id: 'when', label: 'Cuándo' }, { id: 'status', label: 'Estado' }, { id: 'edit' }]}
        rows={events.map((e) => (
          <TableRow hover key={e.id}>
            <TableCell>
              <Box sx={{ typography: 'subtitle2' }}>{e.title}</Box>
              <Box sx={{ typography: 'caption', color: 'text.secondary' }}>{EVENT_TYPES[e.type]}</Box>
            </TableCell>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>{eventWhen(e)}</TableCell>
            <TableCell><Label color={upcoming.has(e.id) ? 'info' : 'default'}>{upcoming.has(e.id) ? 'Próxima' : 'Pasada'}</Label></TableCell>
            <TableCell align="right"><IconButton aria-label={`Editar ${e.title}`} onClick={() => setEditing(e.id)}><Iconify icon="solar:pen-bold" /></IconButton></TableCell>
          </TableRow>
        ))}
      />
      <EventDialog open={editing !== null} event={events.find((e) => e.id === editing) ?? { clientId: client.id }} onClose={() => setEditing(null)} />
    </>
  );
}
