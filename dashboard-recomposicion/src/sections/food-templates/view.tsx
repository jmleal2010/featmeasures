'use client';

import { useMemo, useState } from 'react';

import Button from '@mui/material/Button';

import { newId } from 'src/lib/coach';
import { blockFoods } from 'src/lib/blocks';
import { named , createDiet } from 'src/lib/plan';
import { useCoach } from 'src/store/coach-context';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';

import { Page } from '../common/ui';
import { FoodTable } from '../foods/food-table';
import { FoodDialog } from '../foods/food-form';

/** Alimentos generales: cada cliente trabaja con su propia copia */
export function FoodTemplatesView() {
  const { state, update } = useCoach();
  const [editing, setEditing] = useState<string | null>(null); // '' es uno nuevo
  const [deleting, setDeleting] = useState<string | null>(null);
  const diet = useMemo(() => createDiet({ foods: state.foods }), [state.foods]);
  const usedIn = deleting ? state.blocks.filter((b) => blockFoods(b).includes(deleting)).map((b) => named(b).name) : [];

  return (
    <Page
      title="Alimentos"
      description="Tu lista general, para usarla con cualquier cliente. Cada uno recibe su propia copia, así que cambiar un alimento aquí no toca los menús que ya tienen. Los valores son por 100 g."
      action={<Button variant="contained" startIcon={<Iconify icon="mingcute:add-line" />} onClick={() => setEditing('')}>Nuevo alimento</Button>}
    >
      <FoodTable diet={diet} onEdit={setEditing} onDelete={setDeleting} />

      <FoodDialog
        open={editing !== null}
        foodKey={editing ?? ''}
        food={editing ? state.foods[editing] : undefined}
        group={editing ? diet.groupOf(editing) : 'P'}
        onClose={() => setEditing(null)}
        onSave={(food) => {
          const key = editing || newId();
          update((prev) => ({ ...prev, foods: { ...prev.foods, [key]: food } }));
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Borrar alimento"
        content={
          deleting && (usedIn.length
            ? `«${state.foods[deleting]?.name}» se usa en: ${usedIn.join(', ')}. Cámbialo en esas comidas antes de borrarlo.`
            : `Se borrará «${state.foods[deleting]?.name}» de tu lista. Los clientes que ya lo tienen lo conservan.`)
        }
        action={
          <Button
            variant="contained"
            color="error"
            disabled={!!usedIn.length}
            onClick={() => {
              update((prev) => ({ ...prev, foods: Object.fromEntries(Object.entries(prev.foods).filter(([key]) => key !== deleting)) }));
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
