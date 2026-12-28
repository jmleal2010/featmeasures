'use client';

import type { AvatarProps } from '@mui/material/Avatar';
import type { Client, Payment } from 'src/types/coach';

import Box from '@mui/material/Box';
import Avatar from '@mui/material/Avatar';
import ListItemText from '@mui/material/ListItemText';

import { useCoach } from 'src/store/coach-context';
import { NO_PLAN, planColor, interestPlan, paymentStatus, PAYMENT_STATUS } from 'src/lib/coach';

import { Label } from 'src/components/label';

// ----------------------------------------------------------------------

/** Su foto o, si no tiene, su inicial con el color de su plan */
export function ClientAvatar({ client, sx, ...other }: AvatarProps & { client: Client }) {
  const { state } = useCoach();
  const color = planColor(state, client);
  return (
    <Avatar
      src={client.avatar}
      alt={client.name}
      sx={[
        { typography: 'subtitle1', ...(color && { bgcolor: `${color}.lighter`, color: `${color}.darker` }) },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...other}
    >
      {client.name.charAt(0).toUpperCase()}
    </Avatar>
  );
}

export function ClientName({ client, secondary }: { client: Client; secondary?: React.ReactNode }) {
  return (
    <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
      <ClientAvatar client={client} />
      <ListItemText
        primary={client.name}
        secondary={secondary ?? client.email}
        slotProps={{ primary: { noWrap: true, sx: { typography: 'subtitle2' } }, secondary: { noWrap: true, sx: { typography: 'caption' } } }}
      />
    </Box>
  );
}

export function PlanLabel({ client }: { client: Client }) {
  const { state } = useCoach();
  const wanted = client.status === 'pending' && !client.plan && interestPlan(state, client);
  if (wanted) return <Label variant="outlined" color={wanted.color}>Le interesa {wanted.name}</Label>;
  return <Label color={planColor(state, client) ?? 'default'}>{client.plan?.name ?? NO_PLAN}</Label>;
}

export function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ gap: 2, display: 'flex', typography: 'body2', justifyContent: 'space-between' }}>
      <Box component="span" sx={{ flexShrink: 0, color: 'text.secondary' }}>{label}</Box>
      <Box component="span" sx={{ minWidth: 0, textAlign: 'right', overflowWrap: 'anywhere' }}>{children}</Box>
    </Box>
  );
}

export function PaymentLabel({ payment }: { payment: Payment }) {
  const status = PAYMENT_STATUS[paymentStatus(payment)];
  return <Label color={status.color}>{status.label}</Label>;
}

/** Fila que se abre con el ratón o con el teclado */
export const clickableRow = (label: string, onOpen: () => void) => ({
  hover: true,
  tabIndex: 0,
  'aria-label': label,
  onClick: onOpen,
  onKeyDown: (event: React.KeyboardEvent) => {
    if (event.target === event.currentTarget && event.key === 'Enter') onOpen();
  },
  sx: { cursor: 'pointer', '& td': { whiteSpace: 'nowrap' } },
});
