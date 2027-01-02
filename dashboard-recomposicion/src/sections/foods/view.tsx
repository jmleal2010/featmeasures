'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

import { newId } from 'src/lib/coach';
import { useProgress } from 'src/store/progress-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page } from '../common/ui';
import { FoodTable } from './food-table';
import { FoodDialog } from './food-form';
import { AllergyNote } from './allergens';
import { CopyFoodsDialog } from './copy-foods-dialog';

// ----------------------------------------------------------------------

/** Alimentos de un cliente: los cambios no afectan a los demás */
export function FoodsView() {
  const { client, diet, updateDiet } = useProgress();
  const [editing, setEditing] = useState<string | null>(null); // '' es uno nuevo
  const [deleting, setDeleting] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const inUse = deleting !== null && diet.usesFood(deleting);

  return (
    <Page
      title="Alimentos"
      description={`Los alimentos con los que se montan los bloques y el menú de ${client.name}. Los valores son por 100 g.`}
      action={
        <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
          <Button variant="outlined" color="inherit" startIcon={<Iconify icon="solar:import-bold" />} onClick={() => setCopying(true)}>Traer de los generales</Button>
          <Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing('')}>Nuevo alimento</Button>
        </Box>
      }
    >
      <AllergyNote foods={[]} sx={{ mb: 3 }} />
      <FoodTable diet={diet} onEdit={setEditing} onDelete={setDeleting} />

      <CopyFoodsDialog open={copying} onClose={() => setCopying(false)} />
      <FoodDialog
        open={editing !== null}
        foodKey={editing ?? ''}
        food={editing ? diet.foods[editing] : undefined}
        group={editing ? diet.groupOf(editing) : 'P'}
        onClose={() => setEditing(null)}
        onSave={(food) => updateDiet((d) => ({ ...d, foods: { ...diet.foods, [editing || newId()]: food } }))}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Borrar alimento"
        content={
          deleting && (inUse
            ? `«${diet.foods[deleting]?.name}» aparece en los bloques o en el menú. Cámbialo allí antes de borrarlo.`
            : `Se borrará «${diet.foods[deleting]?.name}» solo para ${client.name}.`)
        }
        action={
          <Button
            variant="contained"
            color="error"
            disabled={inUse}
            onClick={() => {
              const foods = Object.fromEntries(Object.entries(diet.foods).filter(([key]) => key !== deleting));
              updateDiet((d) => ({ ...d, foods }));
              setDeleting(null);
              toast.success('Alimento borrado');
            }}
          >
            Borrar
          </Button>
        }
      />
    </Page>
  );
}
