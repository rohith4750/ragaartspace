'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { formatDate } from '@/lib/dates';

interface AuditEntry {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

const COLUMNS: GridColDef<AuditEntry>[] = [
  {
    field: 'createdAt',
    headerName: 'When',
    type: 'dateTime',
    width: 170,
    valueGetter: (value: string) => new Date(value),
    valueFormatter: (value: Date) => formatDate(value),
  },
  { field: 'actorEmail', headerName: 'Who', width: 220 },
  {
    field: 'actorRole',
    headerName: 'Role',
    width: 110,
    renderCell: ({ value }) => <Chip size="small" label={value} />,
  },
  { field: 'action', headerName: 'Action', width: 155 },
  { field: 'summary', headerName: 'Details', flex: 1, minWidth: 260 },
];

export default function AuditLogPage() {
  const { data: logs = [], isLoading, error } = useQuery<AuditEntry[]>({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => {
      const res = await fetch('/api/audit-logs');
      if (!res.ok) throw new Error('Failed to load audit log');
      return res.json();
    },
  });

  return (
    <>
      <AdminPageHeader
        title="Audit log"
        text="Recent admin and team activity — orders marked paid, refunds, role changes, coupons and settings."
      />

      {error ? (
        <Alert severity="error">Failed to load audit log. Please refresh the page.</Alert>
      ) : (
        <DataGrid
          rows={logs}
          columns={COLUMNS}
          loading={isLoading}
          showToolbar
          autoHeight
          disableRowSelectionOnClick
          getRowHeight={() => 'auto'}
          pageSizeOptions={[25, 50, 100]}
          initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
          slotProps={{ toolbar: { csvOptions: { fileName: 'raaga-audit-log', utf8WithBom: true, allColumns: true } } }}
          localeText={{ noRowsLabel: 'No admin activity logged yet.' }}
          sx={{ '& .MuiDataGrid-cell': { py: 0.75, display: 'flex', alignItems: 'center' } }}
        />
      )}
    </>
  );
}
