'use client';

import type { TableHeadCellProps } from 'src/components/table';

import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableBody from '@mui/material/TableBody';
import CardHeader from '@mui/material/CardHeader';

import { Scrollbar } from 'src/components/scrollbar';
import { useTable, TableHeadCustom, TablePaginationCustom } from 'src/components/table';

// ----------------------------------------------------------------------

type Props = {
  title?: string;
  subheader?: React.ReactNode;
  action?: React.ReactNode;
  /** Pestañas o filtros, encima de la tabla */
  toolbar?: React.ReactNode;
  emptyText?: string;
  headCells: TableHeadCellProps[];
  /** Una TableRow por elemento */
  rows: React.ReactNode[];
  /** Fila fija al final, por ejemplo un total */
  totalRow?: React.ReactNode;
  footer?: React.ReactNode;
  minWidth?: number;
  paginate?: boolean;
  rowsPerPage?: number;
};

/** Tabla única del panel, con la misma estructura que las tablas de Minimals. */
export function DataTable({
  title,
  subheader,
  action,
  toolbar,
  emptyText = 'Todavía no hay datos',
  headCells,
  rows,
  totalRow,
  footer,
  paginate,
  rowsPerPage = 5,
  minWidth = 480,
}: Props) {
  const table = useTable({ defaultRowsPerPage: rowsPerPage });
  const page = Math.min(table.page, Math.max(0, Math.ceil(rows.length / table.rowsPerPage) - 1));
  const visible = paginate
    ? rows.slice(page * table.rowsPerPage, (page + 1) * table.rowsPerPage)
    : rows;

  return (
    <Card>
      {title && <CardHeader title={title} subheader={subheader} action={action} sx={{ mb: 3 }} />}
      {toolbar}

      <Scrollbar>
        <Table sx={{ minWidth }}>
          <TableHeadCustom headCells={headCells} sx={{ whiteSpace: 'nowrap' }} />
          <TableBody>
            {visible}
            {!rows.length && (
              <TableRow>
                <TableCell colSpan={headCells.length} align="center" sx={{ py: 6, color: 'text.secondary' }}>{emptyText}</TableCell>
              </TableRow>
            )}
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
