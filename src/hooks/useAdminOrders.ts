import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { COURIERS } from '@/lib/couriers';
import { sendJson } from '@/lib/send-json';
import type { CustomOrder, Order } from '@/types';

/** Active onboarded courier names merged with the built-in fallback list. */
export function useCourierNames() {
  const { data } = useQuery<{ name: string; isActive: boolean; isDefault: boolean }[]>({
    queryKey: ['admin-couriers'],
    queryFn: async () => {
      const response = await fetch('/api/couriers');
      if (!response.ok) return [];
      return response.json();
    },
  });
  const active = (data ?? []).filter((c) => c.isActive).map((c) => c.name);
  return active.length > 0 ? [...new Set([...active, ...COURIERS])] : COURIERS;
}

/**
 * Every order with its items, shipments, refunds and returns. Shared by the admin pages.
 * Staff only get the parcels that were sent, without prices or payments.
 */
export function useAdminOrders() {
  return useQuery<Order[]>({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const response = await fetch('/api/orders');
      if (!response.ok) throw new Error('Failed to fetch orders');
      return response.json();
    },
  });
}

/** Every request from the custom order page. */
export function useCustomOrders(enabled = true) {
  return useQuery<CustomOrder[]>({
    queryKey: ['custom-orders'],
    enabled,
    queryFn: async () => {
      const response = await fetch('/api/custom-orders');
      if (!response.ok) throw new Error('Failed to fetch custom orders');
      return response.json();
    },
  });
}

/** Sends a change to the server and then reloads what is on screen, even if it failed. */
export function useAdminAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      url,
      body = {},
      method = 'PUT',
    }: {
      url: string;
      body?: object;
      method?: 'POST' | 'PUT' | 'DELETE';
    }) => sendJson(url, body, method),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['custom-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['admin-growth'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });
}
