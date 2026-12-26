'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import ListItemText from '@mui/material/ListItemText';
import TextField from '@mui/material/TextField';
import { useAdminOrders } from '@/hooks/useAdminOrders';
import { orderNumber } from '@/lib/order-status';
import { hasRole, MANAGERS } from '@/lib/roles';
import type { Artwork, Order } from '@/types';
import { navGroupsFor } from './nav';

interface Result {
  id: string;
  group: 'Pages' | 'Orders' | 'Products';
  label: string;
  detail: string;
  href: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  role: string;
}

/** Finds a page, an order or a product, and goes there. */
export default function SearchDialog({ isOpen, onClose, role }: Props) {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-label="Search the dashboard"
      sx={{ '& .MuiDialog-container': { alignItems: 'flex-start' } }}
    >
      <DialogContent>
        {/* Staff may not see the orders of customers. */}
        {hasRole(role, MANAGERS) ? <OrderSearch role={role} onClose={onClose} /> : <Search role={role} onClose={onClose} orders={[]} />}
      </DialogContent>
    </Dialog>
  );
}

function OrderSearch(props: Omit<React.ComponentProps<typeof Search>, 'orders'>) {
  const { data: orders = [] } = useAdminOrders();
  return <Search {...props} orders={orders} />;
}

const filterOptions = createFilterOptions<Result>({
  stringify: ({ label, detail }) => `${label} ${detail}`,
  limit: 30,
});

function Search({ role, onClose, orders }: { role: string; onClose: () => void; orders: Order[] }) {
  const router = useRouter();
  const seesProducts = hasRole(role, MANAGERS);
  const { data: artworks = [] } = useQuery<Artwork[]>({
    queryKey: ['admin-artworks-all'],
    queryFn: async () => {
      const res = await fetch('/api/artworks');
      if (!res.ok) throw new Error('Failed to fetch artworks');
      return res.json();
    },
    enabled: seesProducts,
  });

  const results: Result[] = [
    ...navGroupsFor(role).flatMap(({ links }) =>
      links.map(({ href, label }) => ({ id: href, group: 'Pages' as const, label, detail: '', href }))
    ),
    ...orders.map((order) => ({
      id: order.id,
      group: 'Orders' as const,
      label: `#${orderNumber(order.id)} ${order.customerName}`,
      detail: [order.orderStatus, order.phone, order.email].join(', '),
      href: `/dashboard/orders?order=${order.id}`,
    })),
    ...(seesProducts ? artworks : []).map((artwork) => ({
      id: artwork.id,
      group: 'Products' as const,
      label: artwork.title,
      detail: `${artwork.category}, ${artwork.stock} in stock`,
      href: `/dashboard/artworks?search=${encodeURIComponent(artwork.title)}`,
    })),
  ];

  return (
    <Autocomplete
      options={results}
      groupBy={({ group }) => group}
      getOptionLabel={({ label }) => label}
      getOptionKey={({ id }) => id}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      filterOptions={filterOptions}
      autoHighlight
      openOnFocus
      noOptionsText="Nothing found"
      onChange={(_, result) => {
        if (!result) return;
        onClose();
        router.push(result.href);
      }}
      renderOption={({ key, ...props }, { label, detail }) => (
        <li key={key} {...props}>
          <ListItemText primary={label} secondary={detail} sx={{ my: 0 }} />
        </li>
      )}
      renderInput={(params) => (
        <TextField {...params} autoFocus label="Search" placeholder="A page, order number, customer or product" />
      )}
    />
  );
}
