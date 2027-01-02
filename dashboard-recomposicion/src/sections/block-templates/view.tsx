'use client';

import type { BlockTemplate } from 'src/types/plan';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import { useTheme } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import useMediaQuery from '@mui/material/useMediaQuery';

import { num } from 'src/lib/format';
import { BASE_KCAL } from 'src/lib/nutrition';
import { useCoach } from 'src/store/coach-context';
import { DietProvider } from 'src/store/progress-context';
import { newBlock, copyBlock, blockMacros } from 'src/lib/blocks';
import { named, GROUPS, createDiet, BASE_MACROS } from 'src/lib/plan';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { AccentShape } from '../common/widgets';
import { BlockEditor } from '../blocks/block-editor';
import { MacroSummary } from '../common/macro-summary';
import { ApplyBlockDialog } from '../blocks/apply-dialog';
import { Page, GroupDot, MissingNote } from '../common/ui';
import { blockNamed, BlockFields } from '../blocks/block-form';

// ----------------------------------------------------------------------

/** Plantillas de bloques: cada cliente trabaja con su propia copia */
export function BlockTemplatesView() {
  const { state, update } = useCoach();
  const [editing, setEditing] = useState<BlockTemplate | null>(null);
  const [deleting, setDeleting] = useState<BlockTemplate | null>(null);
  const [applying, setApplying] = useState<BlockTemplate | null>(null);
  const diet = useMemo(() => createDiet({ foods: state.foods }), [state.foods]);
  const create = () => setEditing(newBlock());
  const isNew = !!editing && !state.blocks.some((b) => b.id === editing.id);

  const handleSave = (block: BlockTemplate) => {
    update((prev) => ({
      ...prev,
      blocks: prev.blocks.some((b) => b.id === block.id) ? prev.blocks.map((b) => (b.id === block.id ? block : b)) : [...prev.blocks, block],
    }));
    toast.success('Plantilla guardada');
    setEditing(null);
  };

  return (
    <Page
      title="Comidas"
      description="Tus plantillas de comidas, disponibles para todos los clientes. Al añadir una, el cliente recibe su propia copia con los alimentos que le falten y las cantidades de su objetivo."
      action={<Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={create}>Nueva plantilla</Button>}
    >
      {state.blocks.length ? (
        <Box sx={{ gap: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: 'repeat(3, 1fr)' } }}>
          {state.blocks.map(named).map((b) => (
            <Card key={b.id} sx={{ p: 3, gap: 2.5, display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ zIndex: 1, display: 'flex', alignItems: 'center' }}>
                <Label color={b.fixed ? 'default' : 'primary'}>{b.fixed ? 'Cantidades fijas' : 'Se ajusta al cliente'}</Label>
                <Box sx={{ flexGrow: 1 }} />
                <Tooltip title="Editar"><IconButton aria-label={`Editar ${b.name}`} onClick={() => setEditing(b)}><Iconify icon="solar:pen-bold" /></IconButton></Tooltip>
                <Tooltip title="Crear otra a partir de esta"><IconButton aria-label={`Duplicar ${b.name}`} onClick={() => setEditing({ ...copyBlock(b), name: `${b.name} (copia)`.slice(0, 40) })}><Iconify icon="solar:copy-bold" /></IconButton></Tooltip>
                <Tooltip title="Borrar"><IconButton aria-label={`Borrar ${b.name}`} color="error" onClick={() => setDeleting(b)}><Iconify icon="solar:trash-bin-trash-bold" /></IconButton></Tooltip>
              </Box>
              <div>
                <Typography variant="h5" component="h2" sx={{ overflowWrap: 'anywhere' }}>{b.name}</Typography>
                <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary', overflowWrap: 'anywhere' }}>{[b.when, b.description].filter(Boolean).join('. ')}</Typography>
              </div>
              <div>
                <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>De media, según lo que se elija</Typography>
                <MacroSummary macros={blockMacros(b, diet)} />
              </div>
              <Divider sx={{ borderStyle: 'dashed' }} />
              <Box component="ul" sx={{ p: 0, m: 0, gap: 1.5, flexGrow: 1, display: 'flex', listStyle: 'none', flexDirection: 'column' }}>
                {b.groups.map((g) => (
                  <Box component="li" key={g.type} sx={{ gap: 1, display: 'flex', typography: 'body2' }}>
                    <GroupDot type={g.type} />
                    <Box component="span" sx={{ flexGrow: 1 }}>{GROUPS[g.type].label}</Box>
                    <Box component="span" sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>{g.options.length === 1 ? '1 opción' : `${g.pick} de ${g.options.length} opciones`}</Box>
                  </Box>
                ))}
              </Box>
              <Typography variant="subtitle2">{b.dishes.length === 1 ? '1 plato' : `${b.dishes.length} platos`}</Typography>
              <Button fullWidth size="large" variant="contained" color="inherit" startIcon={<Iconify icon="solar:import-bold" />} onClick={() => setApplying(b)}>Añadir a un cliente</Button>
              <AccentShape color="primary" />
            </Card>
          ))}
        </Box>
      ) : (
        <EmptyContent filled title="No hay plantillas" description="Crea una y podrás añadirla a cualquier cliente." action={<Button variant="contained" onClick={create} sx={{ mt: 3 }}>Nueva plantilla</Button>} sx={{ py: 8 }} />
      )}

      <TemplateDialog block={editing} isNew={isNew} onSave={handleSave} onClose={() => setEditing(null)} />
      <ApplyBlockDialog open={!!applying} template={applying ?? undefined} onClose={() => setApplying(null)} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Borrar plantilla"
        content={`Se borrará ${deleting?.name}. Los clientes que ya la tienen conservan su copia.`}
        action={
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              update((prev) => ({ ...prev, blocks: prev.blocks.filter((b) => b.id !== deleting?.id) }));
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

// ----------------------------------------------------------------------

type DialogProps = { block: BlockTemplate | null; isNew: boolean; onSave: (block: BlockTemplate) => void; onClose: () => void };

function TemplateDialog({ block, ...other }: DialogProps) {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('sm'));
  // Sin cerrar al pulsar fuera: se perdería lo escrito
  return (
    <Dialog open={!!block} fullWidth fullScreen={mobile} maxWidth="lg">
      {block && <TemplateForm key={block.id} block={block} {...other} />}
    </Dialog>
  );
}

function TemplateForm({ block, isNew, onSave, onClose }: DialogProps & { block: BlockTemplate }) {
  const { state } = useCoach();
  const [draft, setDraft] = useState(block);
  const diet = useMemo(() => createDiet({ foods: state.foods }), [state.foods]);
  const groups = draft.groups.filter((g) => g.options.length);
  const ready = blockNamed(draft) && groups.length > 0;

  return (
    <DietProvider value={diet}>
      <DialogTitle>{isNew ? 'Nueva plantilla' : 'Editar plantilla'}</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1, gap: 3, display: 'flex', flexDirection: 'column' }}>
          <MissingNote text={!ready && 'pon el nombre, cuándo se come y al menos una opción'} />
          <BlockFields withKind withDescription block={draft} onChange={setDraft} />
          {!draft.fixed && (
            <Alert severity="info">
              Escribe las cantidades para un día de entreno de {num(BASE_KCAL.training)} kcal ({num(BASE_MACROS.p)} g de proteína, {num(BASE_MACROS.c)} de carbohidratos y {num(BASE_MACROS.f)} de grasas), repartido en tres comidas. Cada cliente recibirá las suyas.
            </Alert>
          )}
          {!isNew && <Alert severity="info" variant="outlined">Los clientes que ya la tienen conservan su copia como está.</Alert>}
          <div>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>La comida, de media según lo que se elija</Typography>
            <MacroSummary macros={blockMacros(draft, diet)} />
          </div>
          <div><BlockEditor block={draft} onSave={setDraft} /></div>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!ready} onClick={() => onSave({ ...draft, groups, name: draft.name.trim(), when: draft.when.trim(), description: draft.description?.trim() || undefined })}>Guardar</Button>
      </DialogActions>
    </DietProvider>
  );
}
