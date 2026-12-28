'use client';

import type { Profile } from 'src/types/progress';

import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import ListItemText from '@mui/material/ListItemText';

import { num } from 'src/lib/format';
import { BMR, tinsley, cunningham, relativeFatMass } from 'src/lib/nutrition';

import { Label } from 'src/components/label';

import { DataTable } from '../common/data-table';

// ----------------------------------------------------------------------

type Props = { profile: Profile; weight: number; waist: number; fat: number | null };

type Row = { name: string; url: string; note: string; value: string; extra: string; tag?: string; color?: 'success' | 'warning' | 'default' };

export function FormulasTab({ profile, weight, waist, fat }: Props) {
  const lean = fat === null ? null : weight * (1 - fat / 100);
  const row = (name: string, url: string, note: string, bmr: number, tag?: string, color?: Row['color']): Row => ({
    name, url, note, tag, color, value: `${num(bmr)} kcal`, extra: `${num(bmr * profile.activity)} kcal`,
  });

  const energy: Row[] = [
    row('ten Haaf y Weijs, 2014', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4183531', 'Hecha con 90 deportistas de 18 a 35 años', BMR.tenHaaf(profile, weight), 'Recomendada', 'success'),
    row('Harris y Benedict, 1918-1919', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1091498', 'Población general. Tiende a quedarse corta en deportistas de más de 79 kg', BMR.harris1919(profile, weight)),
    row('Harris-Benedict revisada, 1984', 'https://pubmed.ncbi.nlm.nih.gov/6741850/', 'Roza y Shizgal la recalcularon con 337 personas', BMR.harris1984(profile, weight)),
    row('Mifflin-St Jeor, 1990', 'https://pubmed.ncbi.nlm.nih.gov/2305711/', '498 personas sanas. Desaconsejada para deportistas', BMR.mifflin(profile, weight), 'Evítala', 'warning'),
  ];
  if (lean !== null) {
    energy.push(
      row('Cunningham, 1980', 'https://pubmed.ncbi.nlm.nih.gov/7435418/', 'Usa la masa magra: buena en deportistas, si la cinta acierta', cunningham(lean)),
      row('Tinsley, 2019', 'https://pubmed.ncbi.nlm.nih.gov/30240568/', 'Usa la masa magra. Solo 27 culturistas', tinsley(lean))
    );
  }

  const rfm = relativeFatMass(profile.sex, profile.height, waist);
  const body: Row[] = [
    {
      name: 'Marina de EE. UU.: Hodgdon y Beckett, 1984',
      url: 'https://apps.dtic.mil/sti/pdfs/ADA143890.pdf',
      note: 'Cintura, cuello y altura. Error típico de 3,5 puntos',
      value: fat === null ? '—' : `${num(fat, 1)} %`,
      extra: lean === null ? '—' : `${num(lean, 1)} kg`,
      tag: 'La que uso',
      color: 'success',
    },
    {
      name: 'Grasa relativa (RFM): Woolcott y Bergman, 2018',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6054651',
      note: 'Solo cintura y altura. Población general: no ve el músculo',
      value: `${num(rfm, 1)} %`,
      extra: `${num(weight * (1 - rfm / 100), 1)} kg`,
    },
  ];

  const table = (title: string, subheader: string, labels: [string, string], rows: Row[], footer: string) => (
    <DataTable
      title={title}
      subheader={subheader}
      minWidth={640}
      headCells={[
        { id: 'name', label: 'Fórmula' },
        { id: 'value', label: labels[0], align: 'right' },
        { id: 'extra', label: labels[1], align: 'right' },
        { id: 'tag', label: '' },
      ]}
      rows={rows.map((r) => (
        <TableRow hover key={r.name}>
          <TableCell>
            <ListItemText
              primary={<Link href={r.url} target="_blank" rel="noopener" color="inherit" underline="always">{r.name}</Link>}
              secondary={r.note}
              slotProps={{ primary: { sx: { typography: 'subtitle2' } }, secondary: { sx: { typography: 'caption' } } }}
            />
          </TableCell>
          <TableCell align="right" sx={{ whiteSpace: 'nowrap', typography: 'subtitle2' }}>{r.value}</TableCell>
          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{r.extra}</TableCell>
          <TableCell>{r.tag && <Label color={r.color}>{r.tag}</Label>}</TableCell>
        </TableRow>
      ))}
      footer={<Typography variant="body2" sx={{ p: 3, color: 'text.secondary' }}>{footer}</Typography>}
    />
  );

  return (
    <Stack spacing={3}>
      {table(
        'Metabolismo basal',
        'Lo que gastas en reposo, con los datos de la calculadora',
        ['Basal', `Al día (×${num(profile.activity, 2)})`],
        energy,
        'Ninguna fórmula mide el gasto: lo estiman a partir de otras personas. Lo más fiable sale de los datos del cliente, en Gasto real.'
      )}
      {table(
        'Grasa corporal',
        'Dos estimaciones con cinta métrica',
        ['Grasa', 'Masa magra'],
        body,
        'Si difieren mucho, no se sabe con seguridad la masa magra de partida. Una DEXA lo aclara mejor que cualquier fórmula.'
      )}
    </Stack>
  );
}
