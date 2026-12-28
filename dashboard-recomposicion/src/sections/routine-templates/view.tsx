'use client';

import type { Routine } from 'src/types/routine';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { useCoach } from 'src/store/coach-context';
import { PHASES, PHASE_NAMES, PHASE_COLORS } from 'src/lib/projection';
import { countSets, newRoutine, copyRoutine, sessionsLabel } from 'src/lib/routine';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page } from '../common/ui';
import { AccentShape } from '../common/widgets';
import { ImportDialog } from '../routine/import-dialog';
import { ALL_PHASES, PhaseLabel } from '../routine/parts';
import { RoutineEditor } from '../routine/routine-editor';

// ----------------------------------------------------------------------

/** Plantillas globales: cada cliente trabaja con su propia copia */
export function RoutineTemplatesView() {
  const { state, update } = useCoach();
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<Routine | null>(null);
  const [deleting, setDeleting] = useState<Routine | null>(null);
  const [importing, setImporting] = useState<Routine | null>(null);

  const isNew = !!editing && !state.routines.some((r) => r.id === editing.id);
  const matches = (r: Routine, value: string) => !value || (r.phase ?? 'all') === value;
  const visible = state.routines.filter((r) => matches(r, filter));
  const create = () => setEditing(newRoutine(PHASES.find((p) => p === filter) ?? null));

  const handleSave = (routine: Routine) => {
    update((prev) => ({
      ...prev,
      routines: prev.routines.some((r) => r.id === routine.id) ? prev.routines.map((r) => (r.id === routine.id ? routine : r)) : [...prev.routines, routine],
    }));
    toast.success('Plantilla guardada');
    setEditing(null);
  };

  return (
    <Page
      title="Rutinas"
      description="Plantillas globales, disponibles para todos tus clientes. Al importar una, el cliente recibe su propia copia: puedes cambiarla sin tocar la plantilla."
      action={<Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={create}>Nueva plantilla</Button>}
    >
      <Tabs value={filter} onChange={(_, v) => setFilter(v)} variant="scrollable" allowScrollButtonsMobile aria-label="Fase" sx={{ mb: 3 }}>
        {[['', 'Todas'], ...PHASES.map((p) => [p, PHASE_NAMES[p]]), ['all', ALL_PHASES]].map(([value, label]) => (
          <Tab key={value} value={value} label={`${label} (${state.routines.filter((r) => matches(r, value)).length})`} />
        ))}
      </Tabs>

      {visible.length ? (
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: 'repeat(3, 1fr)' } }}>
          {visible.map((r) => (
            <Card key={r.id} sx={{ p: 3, gap: 2.5, display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ zIndex: 1, display: 'flex', alignItems: 'center' }}>
                <PhaseLabel phase={r.phase} />
                <Box sx={{ flexGrow: 1 }} />
                <Tooltip title="Editar"><IconButton aria-label={`Editar ${r.name}`} onClick={() => setEditing(r)}><Iconify icon="solar:pen-bold" /></IconButton></Tooltip>
                <Tooltip title="Duplicar"><IconButton aria-label={`Duplicar ${r.name}`} onClick={() => setEditing({ ...copyRoutine(r), name: `${r.name} (copia)`.slice(0, 60) })}><Iconify icon="solar:copy-bold" /></IconButton></Tooltip>
                <Tooltip title="Borrar"><IconButton aria-label={`Borrar ${r.name}`} color="error" onClick={() => setDeleting(r)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton></Tooltip>
              </Box>
              <div>
                <Typography variant="h5" component="h2" sx={{ overflowWrap: 'anywhere' }}>{r.name}</Typography>
                {r.description && <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary', overflowWrap: 'anywhere' }}>{r.description}</Typography>}
              </div>
              <Typography variant="subtitle2">{sessionsLabel(r.sessions.length)} por semana</Typography>
              <Divider sx={{ borderStyle: 'dashed' }} />
              <Box component="ul" sx={{ p: 0, m: 0, gap: 1.5, flexGrow: 1, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
                {r.sessions.map((s) => (
                  <Box component="li" key={s.id} sx={{ gap: 1, display: 'flex', typography: 'body2' }}>
                    <Iconify icon="solar:dumbbell-large-minimalistic-bold" width={16} sx={{ mt: 0.375, flexShrink: 0, color: r.phase ? `${PHASE_COLORS[r.phase]}.main` : 'primary.main' }} />
                    <Box component="span" sx={{ flexGrow: 1, overflowWrap: 'anywhere' }}>{s.name}</Box>
                    <Box component="span" sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>{countSets(s)} series</Box>
                  </Box>
                ))}
              </Box>
              <Button fullWidth size="large" variant="contained" color="inherit" startIcon={<Iconify icon="solar:import-bold" />} onClick={() => setImporting(r)}>Importar a un cliente</Button>
              <AccentShape color={r.phase ? PHASE_COLORS[r.phase] : 'primary'} />
            </Card>
          ))}
        </Box>
      ) : (
        <EmptyContent filled title="No hay plantillas aquí" description="Crea una y podrás importarla a cualquier cliente." action={<Button variant="contained" onClick={create} sx={{ mt: 3 }}>Nueva plantilla</Button>} sx={{ py: 8 }} />
      )}

      <RoutineEditor
        routine={editing}
        title={isNew ? 'Nueva plantilla' : 'Editar plantilla'}
        note={isNew ? undefined : 'Los clientes que ya la importaron conservan su copia como está.'}
        onSave={handleSave}
        onClose={() => setEditing(null)}
      />
      <ImportDialog open={!!importing} template={importing ?? undefined} onClose={() => setImporting(null)} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Borrar plantilla"
        content={`Se borrará ${deleting?.name}. Los clientes que ya la importaron conservan su copia.`}
        action={
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              update((prev) => ({ ...prev, routines: prev.routines.filter((r) => r.id !== deleting?.id) }));
              setDeleting(null);
              toast.success('Plantilla borrada');
            }}
          >
            Borrar
          </Button>
        }
      />
    </Page>
  );
}
