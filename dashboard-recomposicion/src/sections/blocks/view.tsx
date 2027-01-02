'use client';

import type { Block } from 'src/types/plan';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { PLAN } from 'src/lib/plan';
import { newBlock, blockFoods } from 'src/lib/blocks';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page } from '../common/ui';
import { BlockDialog } from './block-form';
import { BlockEditor } from './block-editor';
import { AvoidAlert } from '../foods/allergens';
import { ApplyBlockDialog } from './apply-dialog';
import { AdaptedNotice } from '../common/adapted-notice';

// ----------------------------------------------------------------------

/** Los del plan base se ajustan siempre como el original */
const isPlanBlock = (block: Block) => PLAN.blocks.some((b) => b.id === (block.base ?? block.id));

/** Bloques y platos de un cliente. Al editar se guardan las cantidades que se ven. */
export function BlocksView() {
  const { client, diet, updateDiet, menuDelta } = useProgress();
  const [selected, setSelected] = useState(diet.blocks[0].id);
  const [editing, setEditing] = useState<Block | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const source = diet.blocks.find((b) => b.id === selected) ?? diet.blocks[0];
  const block = diet.adaptBlock(source, menuDelta);
  const original = PLAN.blocks.find((b) => b.id === source.id);

  const save = (next: Block) =>
    updateDiet((d) => ({ ...d, blocks: diet.blocks.map((b) => (b.id === next.id ? next : b)) }));
  const inUse = diet.usesBlock(source.id);

  return (
    <Page
      title="Bloques y platos"
      description={`Cada bloque es una combinación: se eligen opciones de cada grupo. Lo que cambies aquí es solo para ${client.name} y las cantidades cambian cuando apruebas una revisión.`}
      action={
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
          <Button variant="outlined" color="inherit" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing(newBlock(menuDelta))}>Desde cero</Button>
          <Button variant="contained" startIcon={<Iconify icon="solar:import-bold" />} onClick={() => setAdding(true)}>Añadir plantilla</Button>
        </Box>
      }
    >
      <AdaptedNotice sx={{ mb: 3 }} />
      <AvoidAlert sx={{ mb: 3 }} places={diet.blocks.map((b) => ({ label: b.name, foods: blockFoods(b), onClick: () => setSelected(b.id) }))} />
      <Tabs value={source.id} onChange={(_, v) => setSelected(v)} variant="scrollable" aria-label="Bloque" sx={{ mb: 3 }}>
        {diet.blocks.map((b) => <Tab key={b.id} value={b.id} label={b.name} />)}
      </Tabs>
      <Box sx={{ gap: 1, mb: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        <Typography variant="h5" component="h2" sx={{ flexGrow: 1 }}>{block.when}</Typography>
        <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:pen-bold" />} onClick={() => setEditing(block)}>{isPlanBlock(block) ? 'Cambiar nombre' : 'Cambiar datos'}</Button>
        {original && source !== original && (
          <Button size="small" variant="outlined" color="inherit" startIcon={<Iconify icon="solar:restart-bold" />} onClick={() => setDeleting(true)}>Volver al original</Button>
        )}
        {!original && (
          <Button size="small" color="error" startIcon={<Iconify icon="solar:trash-bin-trash-bold" />} onClick={() => setDeleting(true)}>Borrar bloque</Button>
        )}
      </Box>
      <BlockEditor block={block} onSave={save} />

      <ApplyBlockDialog open={adding} clientId={client.id} onApplied={setSelected} onClose={() => setAdding(false)} />
      <BlockDialog
        block={editing}
        title={editing?.id === block.id ? 'Editar bloque' : 'Nuevo bloque'}
        withKind={!!editing && !isPlanBlock(editing)}
        onSave={(next) => {
          if (diet.blocks.some((b) => b.id === next.id)) save(next);
          else updateDiet((d) => ({ ...d, blocks: [...diet.blocks, next] }));
          setSelected(next.id);
        }}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={original ? 'Volver al original' : 'Borrar bloque'}
        content={
          original
            ? `Se perderán los cambios que has hecho en ${block.name} para ${client.name}.`
            : inUse
              ? `${block.name} está en el menú semanal. Cámbialo allí antes de borrarlo.`
              : `Se borrará ${block.name} con sus platos.`
        }
        action={
          <Button
            variant="contained"
            color="error"
            disabled={!original && inUse}
            onClick={() => {
              if (original) {
                // Si el original usa un alimento que se borró, vuelve con él
                const keys = [...original.groups.flatMap((g) => g.options.flat()), ...original.dishes.flatMap((d) => d.items)].map(([key]) => key);
                const missing = Object.fromEntries(keys.filter((key) => !diet.foods[key]).map((key) => [key, PLAN.foods[key]]));
                updateDiet((d) => ({ ...d, foods: { ...diet.foods, ...missing }, blocks: diet.blocks.map((b) => (b.id === original.id ? original : b)) }));
              } else updateDiet((d) => ({ ...d, blocks: diet.blocks.filter((b) => b.id !== source.id) }));
              setDeleting(false);
              toast.success(original ? 'Bloque restablecido' : 'Bloque borrado');
            }}
          >
            {original ? 'Restablecer' : 'Borrar'}
          </Button>
        }
      />
    </Page>
  );
}
