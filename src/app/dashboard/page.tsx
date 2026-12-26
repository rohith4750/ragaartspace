'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ArrowForward from '@mui/icons-material/ArrowForward';
import CurrencyRupee from '@mui/icons-material/CurrencyRupee';
import Group from '@mui/icons-material/Group';
import LocalShipping from '@mui/icons-material/LocalShipping';
import Palette from '@mui/icons-material/Palette';
import ReceiptLong from '@mui/icons-material/ReceiptLong';
import ShoppingBag from '@mui/icons-material/ShoppingBag';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import StatusBadge from '@/components/orders/StatusBadge';
import NextLink from '@/components/ui/NextLink';
import { useAdminOrders } from '@/hooks/useAdminOrders';
import { indianDay } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import { DISPATCHED_STATUSES, netRevenue, ORDER_STATUS, orderNumber, UNPAID_STATUSES } from '@/lib/order-status';
import type { AnalyticsData, Artwork, Order } from '@/types';

const DAY = 24 * 60 * 60 * 1000;

const STATUS_COLOURS: Record<string, string> = {
  [ORDER_STATUS.PENDING]: '#f4b81c',
  [ORDER_STATUS.PROCESSING]: '#4a90b8',
  [ORDER_STATUS.SHIPPED]: '#7a5ea8',
  [ORDER_STATUS.DELIVERED]: '#1e5a3c',
  [ORDER_STATUS.RETURNED]: '#8a7a72',
  [ORDER_STATUS.CANCELLED]: '#a8231b',
};

const itemTitles = (order: Order) =>
  order.items.map((item) => `${item.title} × ${item.quantity}`).join(', ');

export default function DashboardOverviewPage() {
  const { data: stats, isLoading: statsLoading } = useQuery<AnalyticsData>({
    queryKey: ['admin-analytics'],
    queryFn: async () => {
      const res = await fetch('/api/analytics');
      if (!res.ok) throw new Error('Failed to fetch analytics');
      return res.json();
    },
  });
  const { data: allOrders = [], isLoading: ordersLoading, error: ordersError, dataUpdatedAt } = useAdminOrders();
  const { data: artworks = [] } = useQuery<Artwork[]>({
    queryKey: ['admin-artworks-all'],
    queryFn: async () => {
      const res = await fetch('/api/artworks');
      if (!res.ok) throw new Error('Failed to fetch artworks');
      return res.json();
    },
  });

  // Without checkouts nobody has paid for.
  const orders = allOrders.filter((o) => !UNPAID_STATUSES.includes(o.orderStatus));
  // After refunds.
  const paidOrders = orders.filter((o) => netRevenue(o) > 0);
  const sales = (list: Order[]) => list.reduce((sum, o) => sum + netRevenue(o), 0);

  const lastDay = sales(paidOrders.filter((o) => +new Date(o.createdAt) >= dataUpdatedAt - DAY));
  const averageOrder = paidOrders.length > 0 ? sales(paidOrders) / paidOrders.length : 0;

  const ordersByEmail = countBy(orders.map((o) => o.email.toLowerCase()));
  const customers = Object.values(ordersByEmail);
  const cameBack =
    customers.length > 0 ? (customers.filter((count) => count > 1).length / customers.length) * 100 : 0;

  const categorySales: Record<string, number> = {};
  for (const item of paidOrders.flatMap((o) => o.items)) {
    categorySales[item.category] = (categorySales[item.category] ?? 0) + item.unitPrice * item.quantity;
  }
  const bestCategory = Object.entries(categorySales).sort(([, a], [, b]) => b - a)[0]?.[0] ?? 'None yet';

  const carriers = Object.entries(
    countBy(
      orders
        .filter((o) => DISPATCHED_STATUSES.includes(o.orderStatus))
        .flatMap((o) => o.shipments[0]?.courierPartner || [])
    )
  );

  const alerts: { severity: 'error' | 'warning' | 'info'; title: string; text: string }[] = [
    ...artworks
      .filter(({ stock }) => stock <= 2)
      .map(({ title, stock }) =>
        stock > 0
          ? { severity: 'warning' as const, title: `Low stock: ${title}`, text: `Only ${stock} left.` }
          : { severity: 'error' as const, title: `Sold out: ${title}`, text: 'Customers cannot buy it now.' }
      ),
    ...orders
      .filter(({ amount }) => amount >= 15000)
      .map((o) => ({
        severity: 'info' as const,
        title: 'Big order',
        text: `${o.customerName} bought ${itemTitles(o)} for ${formatRupees(o.amount)}.`,
      })),
    ...orders
      .filter(
        (o) =>
          (o.orderStatus === ORDER_STATUS.PENDING || o.orderStatus === ORDER_STATUS.PROCESSING) &&
          +new Date(o.createdAt) < dataUpdatedAt - 5 * DAY
      )
      .map((o) => ({
        severity: 'error' as const,
        title: 'Late order',
        text: `Order #${orderNumber(o.id)} has been waiting for more than 5 days.`,
      })),
  ];

  const cards = [
    {
      title: 'Sales',
      value: formatRupees(stats?.totalRevenue ?? 0),
      text: `Last 24 hours: ${formatRupees(lastDay)}`,
      icon: CurrencyRupee,
      color: 'primary.main',
    },
    {
      title: 'Orders',
      value: stats?.totalOrders ?? 0,
      text: `${stats?.pendingOrders ?? 0} to prepare`,
      icon: ReceiptLong,
      color: 'info.main',
    },
    {
      title: 'Products',
      value: stats?.totalArtworks ?? 0,
      text: `${artworks.filter(({ stock }) => stock === 0).length} sold out`,
      icon: Palette,
      color: 'secondary.dark',
    },
    {
      title: 'On the way',
      value: orders.filter((o) => o.orderStatus === ORDER_STATUS.SHIPPED).length,
      text: 'With the courier',
      icon: LocalShipping,
      color: '#7a5ea8',
    },
    {
      title: 'Customers',
      value: stats?.totalCustomers ?? 0,
      text: `${cameBack.toFixed(1)}% came back`,
      icon: Group,
      color: 'success.main',
    },
  ];

  return (
    <>
      <AdminPageHeader title="Your shop today" text="Sales, orders and stock in one place.">
        <Chip
          variant="outlined"
          label={`Updated: ${dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : '…'}`}
        />
      </AdminPageHeader>

      {ordersError && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Sales and orders could not be loaded. Only admins can see them.
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 2 }}>
        {cards.map(({ title, value, text, icon: Icon, color }) => (
          <Grid key={title} size={{ xs: 6, lg: 'grow' }}>
            <Card sx={{ p: 2, height: '100%' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography sx={{ color: 'text.secondary', fontWeight: 600 }}>{title}</Typography>
                <Avatar variant="rounded" sx={{ bgcolor: color, color: '#fff', width: 36, height: 36 }}>
                  <Icon fontSize="small" />
                </Avatar>
              </Stack>
              <Typography variant="h4" component="p" sx={{ mt: 1 }}>
                {statsLoading ? <Skeleton width="60%" /> : value}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {text}
              </Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <SalesChart orders={paidOrders} now={dataUpdatedAt} isLoading={ordersLoading} />
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <StatusChart orders={orders} isLoading={ordersLoading} />
        </Grid>

        <Grid size={{ xs: 12, lg: 8 }}>
          <Panel
            title="Latest orders"
            side={
              <Button size="small" component={NextLink} href="/dashboard/orders" endIcon={<ArrowForward />}>
                All orders
              </Button>
            }
          >
            <LatestOrders orders={orders.slice(0, 5)} isLoading={ordersLoading} />
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Panel title="Please check" side={<Chip size="small" color="warning" label={alerts.length} />}>
            <Stack spacing={1} sx={{ maxHeight: 340, overflowY: 'auto' }}>
              {alerts.length === 0 ? (
                <Typography sx={{ color: 'text.secondary' }}>Nothing to check. All is well.</Typography>
              ) : (
                alerts.map(({ severity, title, text }, i) => (
                  <Alert key={i} severity={severity}>
                    <AlertTitle>{title}</AlertTitle>
                    {text}
                  </Alert>
                ))
              )}
            </Stack>
          </Panel>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Panel title="Sales">
            <Fact name="Average order" value={formatRupees(Math.round(averageOrder))} />
            <Fact name="Best category" value={bestCategory} />
            <Fact name="Customers who came back" value={`${cameBack.toFixed(1)}%`} />
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Panel title="Couriers">
            {carriers.length === 0 ? (
              <Typography sx={{ color: 'text.secondary' }}>No parcels sent yet.</Typography>
            ) : (
              carriers.map(([carrier, count]) => <Fact key={carrier} name={carrier} value={`${count} shipments`} />)
            )}
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Panel title="Quick links">
            <Typography sx={{ color: 'text.secondary', mb: 2 }}>
              Change your products and stock, or send orders.
            </Typography>
            <Stack spacing={1}>
              <Button component={NextLink} href="/dashboard/artworks" variant="contained" startIcon={<Palette />}>
                Products
              </Button>
              <Button component={NextLink} href="/dashboard/orders" variant="outlined" startIcon={<ShoppingBag />}>
                Orders
              </Button>
            </Stack>
          </Panel>
        </Grid>
      </Grid>
    </>
  );
}

function countBy(names: string[]) {
  const counts: Record<string, number> = {};
  for (const name of names) counts[name] = (counts[name] ?? 0) + 1;
  return counts;
}

function Panel({ title, side, children }: { title: string; side?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card component="section" sx={{ p: 2, height: '100%' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
        {side}
      </Stack>
      {children}
    </Card>
  );
}

function Fact({ name, value }: { name: string; value: string }) {
  return (
    <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', py: 0.75 }}>
      <Typography sx={{ color: 'text.secondary' }}>{name}</Typography>
      <Typography sx={{ fontWeight: 700, textAlign: 'right' }}>{value}</Typography>
    </Stack>
  );
}

/** What came in on each day in India, after refunds. */
function SalesChart({ orders, now, isLoading }: { orders: Order[]; now: number; isLoading: boolean }) {
  const [length, setLength] = useState(30);

  const byDay: Record<number, number> = {};
  for (const order of orders) {
    const day = indianDay(new Date(order.createdAt));
    byDay[day] = (byDay[day] ?? 0) + netRevenue(order);
  }
  const days = Array.from({ length }, (_, i) => new Date(now - (length - 1 - i) * DAY));
  const amounts = days.map((day) => byDay[indianDay(day)] ?? 0);

  return (
    <Panel
      title={`${formatRupees(amounts.reduce((sum, amount) => sum + amount, 0))} in ${length} days`}
      side={
        <ToggleButtonGroup
          size="small"
          exclusive
          value={length}
          onChange={(_, value) => value && setLength(value)}
          aria-label="How many days"
        >
          {[7, 30, 90].map((value) => (
            <ToggleButton key={value} value={value} aria-label={`${value} days`}>
              {value}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      }
    >
      {isLoading ? (
        <Skeleton variant="rounded" height={260} />
      ) : !now ? (
        <Typography sx={{ color: 'text.secondary' }}>There are no sales to show.</Typography>
      ) : (
        <BarChart
          height={260}
          hideLegend
          borderRadius={5}
          margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
          grid={{ horizontal: true }}
          xAxis={[
            {
              scaleType: 'band',
              data: days.map((day) =>
                day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
              ),
            },
          ]}
          yAxis={[{ width: 64, min: 0, valueFormatter: (value: number) => formatRupees(value) }]}
          series={[
            { data: amounts, label: 'Sales', color: '#a8231b', valueFormatter: (value) => formatRupees(value ?? 0) },
          ]}
        />
      )}
    </Panel>
  );
}

function StatusChart({ orders, isLoading }: { orders: Order[]; isLoading: boolean }) {
  const counts = Object.entries(countBy(orders.map(({ orderStatus }) => orderStatus)));

  return (
    <Panel title="Orders by status">
      {isLoading ? (
        <Skeleton variant="circular" width={200} height={200} sx={{ mx: 'auto' }} />
      ) : counts.length === 0 ? (
        <Typography sx={{ color: 'text.secondary' }}>No orders placed yet.</Typography>
      ) : (
        <PieChart
          height={200}
          series={[
            {
              data: counts.map(([status, count]) => ({
                id: status,
                value: count,
                label: `${status} (${count})`,
                color: STATUS_COLOURS[status] ?? '#8a7a72',
              })),
              innerRadius: 55,
              paddingAngle: 2,
              cornerRadius: 4,
            },
          ]}
          slotProps={{ legend: { direction: 'horizontal', position: { vertical: 'bottom', horizontal: 'center' } } }}
        />
      )}
    </Panel>
  );
}

function LatestOrders({ orders, isLoading }: { orders: Order[]; isLoading: boolean }) {
  if (isLoading) return <Skeleton variant="rounded" height={240} />;
  if (orders.length === 0) return <Typography sx={{ color: 'text.secondary' }}>No orders placed yet.</Typography>;

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Order</TableCell>
            <TableCell>Customer</TableCell>
            <TableCell>Items</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Amount</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id} hover>
              <TableCell>
                <Button size="small" component={NextLink} href={`/dashboard/orders?order=${order.id}`}>
                  #{orderNumber(order.id)}
                </Button>
              </TableCell>
              <TableCell>
                {order.customerName}
                <Box sx={{ color: 'text.secondary' }}>{order.phone}</Box>
              </TableCell>
              <TableCell>
                {itemTitles(order)}
                {DISPATCHED_STATUSES.includes(order.orderStatus) && order.shipments[0] && (
                  <Box sx={{ color: 'text.secondary' }}>
                    {order.shipments[0].courierPartner} #{order.shipments[0].trackingId}
                  </Box>
                )}
              </TableCell>
              <TableCell>
                <StatusBadge status={order.orderStatus} />
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                {formatRupees(order.amount)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
