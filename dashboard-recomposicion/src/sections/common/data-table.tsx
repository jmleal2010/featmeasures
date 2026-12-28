'use client';

import type { TableHeadCellProps } from 'src/components/table';

import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Divider from '@mui/material/Divider';
import TableBody from '@mui/material/TableBody';
import CardHeader from '@mui/material/CardHeader';

import { Scrollbar } from 'src/components/scrollbar';
import { useTable, TableHeadCustom, TablePaginationCustom } from 'src/components/table';

// ----------------------------------------------------------------------

type Props = {
  title: string;
  subheader?: React.ReactNode;
  action?: React.ReactNode;
  headCells: TableHeadCellProps[];
  /** Una TableRow por elemento */
  rows: React.ReactNode[];
  /** Fila fija al final, por ejemplo un total */
  totalRow?: React.ReactNode;
  footer?: React.ReactNode;
  minWidth?: number;
  paginate?: boolean;
};

/** Tabla única del panel, con la misma estructura que las tablas de Minimals. */
export function DataTable({
  title,
  subheader,
  action,
  headCells,
  rows,
  totalRow,
  footer,
  paginate,
  minWidth = 480,
}: Props) {
  const table = useTable({ defaultRowsPerPage: 5 });
  const page = Math.min(table.page, Math.max(0, Math.ceil(rows.length / table.rowsPerPage) - 1));
  const visible = paginate
    ? rows.slice(page * table.rowsPerPage, (page + 1) * table.rowsPerPage)
    : rows;

  return (
    <Card>
      <CardHeader title={title} subheader={subheader} action={action} sx={{ mb: 3 }} />

      <Scrollbar>
        <Table sx={{ minWidth }}>
          <TableHeadCustom headCells={headCells} sx={{ whiteSpace: 'nowrap' }} />
          <TableBody>
            {visible}
            {totalRow}
          </TableBody>
        </Table>
      </Scrollbar>

      {(paginate || footer) && <Divider sx={{ borderStyle: 'dashed' }} />}
      {paginate && (
        <TablePaginationCustom
          page={page}
          count={rows.length}
          rowsPerPage={table.rowsPerPage}
          onPageChange={table.onChangePage}
          onRowsPerPageChange={table.onChangeRowsPerPage}
        />
      )}
      {footer}
    </Card>
  );
}
