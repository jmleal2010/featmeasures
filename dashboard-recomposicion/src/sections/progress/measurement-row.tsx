'use client';

import type { Measurement } from 'src/types/progress';

import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import ListItemText from '@mui/material/ListItemText';

import { num, fDate } from 'src/lib/format';

import { Label } from 'src/components/label';

import { MeasurementActions } from '../common/measurement-actions';

// ----------------------------------------------------------------------

type Props = {
  row: Measurement;
  fat: number | null;
  lean: number | null;
};

const show = (n: number | null | undefined, unit: string) => (n == null ? '—' : `${num(n, 1)} ${unit}`);

export function MeasurementRow({ row, fat, lean }: Props) {
  const date = fDate(row.date);

  return (
    <TableRow hover sx={{ '& td': { whiteSpace: 'nowrap' } }}>
        <TableCell>
          <ListItemText
            primary={date}
            secondary={row.notes}
            slotProps={{
              primary: { sx: { typography: 'subtitle2' } },
              secondary: { noWrap: true, title: row.notes, sx: { maxWidth: 180, typography: 'caption' } },
            }}
          />
        </TableCell>
        <TableCell>{show(row.weight, 'kg')}</TableCell>
        <TableCell>{show(row.waist, 'cm')}</TableCell>
        <TableCell>{show(row.neck, 'cm')}</TableCell>
        <TableCell>{show(fat, '%')}</TableCell>
        <TableCell>{show(lean, 'kg')}</TableCell>
        <TableCell>
          <Label color={row.strength === 'same' ? 'success' : 'error'}>{row.strength === 'same' ? 'Igual o mejor' : 'Peor'}</Label>
        </TableCell>
        <TableCell>{[row.bench, row.squat, row.row].map((v) => (v == null ? '—' : num(v, v % 1 ? 1 : 0))).join(' / ')}</TableCell>
        <TableCell align="right">
          <MeasurementActions measurement={row} />
        </TableCell>
      </TableRow>
  );
}
