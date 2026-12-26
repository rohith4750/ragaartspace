'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Delete from '@mui/icons-material/Delete';
import PersonAdd from '@mui/icons-material/PersonAdd';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useNotify } from '@/components/providers/NotifyProvider';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import PasswordField from '@/components/ui/PasswordField';
import { sendJson } from '@/lib/send-json';

interface DBUser {
  id: string;
  name: string | null;
  email: string;
  role: string;
  createdAt: string;
}

const TEAM_ROLES = ['ADMIN', 'MANAGER', 'STAFF'];

const NEW_USER = { name: '', email: '', password: '', role: 'STAFF' };
type Errors = Partial<Record<keyof typeof NEW_USER, string>>;

export default function UsersPage() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const isPhone = useMediaQuery(useTheme().breakpoints.down('md'));
  const [activeTab, setActiveTab] = useState<'internal' | 'customers'>('internal');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [newUser, setNewUser] = useState(NEW_USER);
  const [errors, setErrors] = useState<Errors>({});

  const [deleting, setDeleting] = useState<DBUser | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const { data: users = [], isLoading, error } = useQuery<DBUser[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const response = await fetch('/api/users');
      if (!response.ok) throw new Error('Failed to fetch users');
      return response.json();
    },
  });
  const reload = () => queryClient.invalidateQueries({ queryKey: ['admin-users'] });

  const createUser = useMutation({
    mutationFn: () => sendJson('/api/users', newUser),
    onSuccess: () => {
      reload();
      setIsFormOpen(false);
      notify('User created');
    },
  });

  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => sendJson(`/api/users/${id}`, { role }, 'PUT'),
    onSuccess: () => notify('Role changed'),
    onError: (err) => notify(err.message, 'error'),
    // Waits for the new list, so the old role does not come back for a moment.
    onSettled: reload,
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) => sendJson(`/api/users/${id}`, {}, 'DELETE'),
    onSuccess: () => {
      reload();
      notify('User deleted');
    },
    onError: (err) => notify(err.message, 'error'),
    onSettled: () => setIsDeleteOpen(false),
  });

  const openForm = () => {
    setNewUser(NEW_USER);
    setErrors({});
    createUser.reset();
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found: Errors = {};
    if (!newUser.name.trim()) found.name = 'Please enter a name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newUser.email)) found.email = 'Please enter a valid email address.';
    if (newUser.password.length < 6) found.password = 'Please use at least 6 characters.';
    setErrors(found);
    if (Object.keys(found).length === 0) createUser.mutate();
  };

  /** What every field of the form has in common. */
  const field = (name: keyof typeof NEW_USER, hint?: string) => ({
    required: true,
    value: newUser[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setNewUser({ ...newUser, [name]: e.target.value }),
    error: !!errors[name],
    helperText: errors[name] ?? hint,
  });

  const isTeam = activeTab === 'internal';
  const rows = users.filter((user) => TEAM_ROLES.includes(user.role) === isTeam);

  const columns: GridColDef<DBUser>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 140,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{row.name || 'Not provided'}</Typography>
          {isPhone && (
            <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
              {row.email}
            </Typography>
          )}
        </Box>
      ),
    },
    { field: 'email', headerName: 'Email', flex: 1.2, minWidth: 200 },
    {
      field: 'role',
      headerName: 'Role',
      width: isPhone ? 130 : 170,
      renderCell: ({ row }) =>
        isTeam ? (
          <Select
            size="small"
            fullWidth
            value={changeRole.isPending && changeRole.variables.id === row.id ? changeRole.variables.role : row.role}
            disabled={changeRole.isPending && changeRole.variables.id === row.id}
            onChange={(e) => changeRole.mutate({ id: row.id, role: e.target.value })}
            // The arrow keys are for this list, not for the table around it.
            onKeyDown={(e) => e.stopPropagation()}
            inputProps={{ 'aria-label': `Role of ${row.name || row.email}` }}
          >
            <MenuItem value="ADMIN">Admin</MenuItem>
            <MenuItem value="MANAGER">Manager</MenuItem>
            <MenuItem value="STAFF">Staff</MenuItem>
            <MenuItem value="USER">User (revoke)</MenuItem>
          </Select>
        ) : (
          <Chip size="small" label="Customer" />
        ),
    },
    {
      field: 'createdAt',
      headerName: 'Registered',
      type: 'date',
      width: 140,
      valueGetter: (value: string) => new Date(value),
      valueFormatter: (value: Date) =>
        value.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 80,
      align: 'right',
      headerAlign: 'right',
      sortable: false,
      filterable: false,
      disableExport: true,
      renderCell: ({ row }) => (
        <Tooltip title="Delete">
          <IconButton
            color="error"
            onClick={() => {
              setDeleting(row);
              setIsDeleteOpen(true);
            }}
            aria-label={`Delete ${row.name || row.email}`}
          >
            <Delete />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader title="Users & roles" text="Your team, what they may do here, and the customers with an account.">
        <Button variant="contained" startIcon={<PersonAdd />} onClick={openForm}>
          Add team member
        </Button>
      </AdminPageHeader>

      <Tabs value={activeTab} onChange={(_, tab) => setActiveTab(tab)} aria-label="Kind of user" sx={{ mb: 2 }}>
        <Tab value="internal" label="Team" />
        <Tab value="customers" label="Customers" />
      </Tabs>

      {error ? (
        <Alert severity="error">Failed to load users. Please refresh the page.</Alert>
      ) : (
        <DataGrid
          // Starts again with the columns that fit when the screen changes.
          key={String(isPhone)}
          rows={rows}
          columns={columns}
          loading={isLoading}
          showToolbar
          disableRowSelectionOnClick
          getRowHeight={() => 'auto'}
          pageSizeOptions={[10, 25, 50, 100]}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
            columns: { columnVisibilityModel: isPhone ? { email: false, createdAt: false } : {} },
            // The search also looks in columns that a phone has no space for.
            filter: { filterModel: { items: [], quickFilterExcludeHiddenColumns: false } },
          }}
          slotProps={{ toolbar: { csvOptions: { fileName: isTeam ? 'team' : 'customers', allColumns: true } } }}
          localeText={{ noRowsLabel: 'No users here yet.' }}
          sx={{ '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', py: 0.75 }, minHeight: 240 }}
        />
      )}

      <Dialog
        open={isFormOpen}
        // A tap next to the form should not throw away what someone typed.
        onClose={(_, reason) => reason !== 'backdropClick' && !createUser.isPending && setIsFormOpen(false)}
        fullWidth
        maxWidth="xs"
        aria-labelledby="new-user-title"
        slotProps={{ paper: { component: 'form', onSubmit: handleSubmit, noValidate: true } as object }}
      >
        <DialogTitle id="new-user-title">Add team member</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {createUser.error && <Alert severity="error">{createUser.error.message}</Alert>}
            <TextField label="Full name" autoComplete="off" {...field('name')} />
            <TextField label="Email" type="email" autoComplete="off" {...field('email')} />
            <PasswordField
              label="First password"
              autoComplete="new-password"
              {...field('password', 'At least 6 characters')}
            />
            <TextField select label="Role" {...field('role')}>
              <MenuItem value="STAFF">Staff (overview, shipments, videos)</MenuItem>
              <MenuItem value="MANAGER">Manager (also products and orders)</MenuItem>
              <MenuItem value="ADMIN">Admin (everything)</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setIsFormOpen(false)} disabled={createUser.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={createUser.isPending}>
            Create account
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        title="Delete this user?"
        text={`The account of ${deleting?.name || deleting?.email} will be deleted for good.`}
        action="Delete"
        isBusy={deleteUser.isPending}
        onConfirm={() => deleting && deleteUser.mutate(deleting.id)}
        onClose={() => setIsDeleteOpen(false)}
      />
    </>
  );
}
