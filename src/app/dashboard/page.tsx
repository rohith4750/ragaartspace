'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import ArrowForward from '@mui/icons-material/ArrowForward';
import CurrencyRupee from '@mui/icons-material/CurrencyRupee';
import Group from '@mui/icons-material/Group';
import Palette from '@mui/icons-material/Palette';
import PendingActions from '@mui/icons-material/PendingActions';
import ReceiptLong from '@mui/icons-material/ReceiptLong';
import ShoppingBag from '@mui/icons-material/ShoppingBag';
import TrendingDown from '@mui/icons-material/TrendingDown';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import StatusBadge from '@/components/orders/StatusBadge';
import NextLink from '@/components/ui/NextLink';
import { useAdminOrders, useCustomOrders } from '@/hooks/useAdminOrders';
import { indianDay } from '@/lib/dates';
import { formatRupees, toPaise, toRupees } from '@/lib/money';
import { DISPATCHED_STATUSES, isPaid, netRevenue, ORDER_STATUS, orderNumber, UNPAID_STATUSES } from '@/lib/order-status';
import { canOpen } from '@/lib/roles';
import type { Artwork, Order } from '@/types';

const DAY = 24 * 60 * 60 * 1000;
const PERIODS = [7, 30, 90, 0] as const; // 0 = All time
type Period = (typeof PERIODS)[number];
type TabKey = 'overview' | 'paintings' | 'growth';

interface GrowthEvents {
  views: number;
  addToCart: number;
  viewsByArtwork: Record<string, number>;
  cartsByArtwork: Record<string, number>;
  viewsBySource: Record<string, number>;
}

const STATUS_COLOURS: Record<string, string> = {
  [ORDER_STATUS.PENDING]: '#f4b81c',
  [ORDER_STATUS.PROCESSING]: '#4a90b8',
  [ORDER_STATUS.SHIPPED]: '#7a5ea8',
  [ORDER_STATUS.DELIVERED]: '#1e5a3c',
  [ORDER_STATUS.RETURNED]: '#8a7a72',
  [ORDER_STATUS.CANCELLED]: '#a8231b',
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const itemTitles = (order: Order) =>
  order.items.map((item) => `${item.title} × ${item.quantity}`).join(', ');

const countBy = (names: string[]) => {
  const counts: Record<string, number> = {};
  for (const name of names) counts[name] = (counts[name] ?? 0) + 1;
  return counts;
};

const pctDelta = (current: number, previous: number): number | null => {
  if (previous === 0) return current > 0 ? 100 : null;
  return Math.round(((current - previous) / previous) * 100);
};

const extractState = (order: Order) => {
  if (order.state) return order.state;
  const match = order.address.match(/,\s*([^,-]+?)\s*-\s*\d{6}\s*$/);
  return match?.[1]?.trim() || 'Other';
};

const refundedTotal = (order: Order) =>
  toRupees(order.refunds.reduce((sum, r) => sum + toPaise(r.amount), 0));

export default function DashboardOverviewPage() {
  const role = useSession().data?.user?.role ?? '';
  const [period, setPeriod] = useState<Period>(30);
  const [tab, setTab] = useState<TabKey>('overview');

  const { data: allOrders = [], isLoading: ordersLoading, error: ordersError, dataUpdatedAt } = useAdminOrders();
  const { data: customOrders = [] } = useCustomOrders(canOpen('/dashboard/custom-orders', role));
  const { data: artworks = [] } = useQuery<Artwork[]>({
    queryKey: ['admin-artworks-all'],
    queryFn: async () => {
      const res = await fetch('/api/artworks');
      if (!res.ok) throw new Error('Failed to fetch artworks');
      return res.json();
    },
  });
  const { data: growth } = useQuery<GrowthEvents>({
    queryKey: ['admin-growth', period],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/growth?days=${period}`);
      if (!res.ok) throw new Error('Failed to fetch growth analytics');
      return res.json();
    },
  });

  const now = dataUpdatedAt || 0;
  const inRange = (date: string | Date, from: number, to: number) => {
    const t = +new Date(date);
    return t >= from && t < to;
  };

  // Current & previous period order slices
  const periodOrders =
    period === 0 ? allOrders : allOrders.filter((o) => now && inRange(o.createdAt, now - period * DAY, now + DAY));
  const prevPeriodOrders =
    period === 0 || !now
      ? []
      : allOrders.filter((o) => inRange(o.createdAt, now - period * 2 * DAY, now - period * DAY));

  const orders = periodOrders.filter((o) => !UNPAID_STATUSES.includes(o.orderStatus));
  const unpaidOrders = periodOrders.filter((o) => UNPAID_STATUSES.includes(o.orderStatus));
  const paidOrders = orders.filter((o) => netRevenue(o) > 0);
  const prevOrders = prevPeriodOrders.filter((o) => !UNPAID_STATUSES.includes(o.orderStatus));
  const prevPaidOrders = prevOrders.filter((o) => netRevenue(o) > 0);

  const sales = (list: Order[]) => toRupees(list.reduce((sum, o) => sum + toPaise(netRevenue(o)), 0));
  const totalSales = sales(paidOrders);
  const prevSales = sales(prevPaidOrders);
  const aov = paidOrders.length > 0 ? totalSales / paidOrders.length : 0;
  const prevAov = prevPaidOrders.length > 0 ? prevSales / prevPaidOrders.length : 0;
  const uniqueCustomers = new Set(orders.map((o) => o.email.toLowerCase())).size;
  const prevCustomers = new Set(prevOrders.map((o) => o.email.toLowerCase())).size;
  const abandonedValue = toRupees(unpaidOrders.reduce((sum, o) => sum + toPaise(o.amount), 0));

  const allOrdersByEmail = countBy(allOrders.filter((o) => !UNPAID_STATUSES.includes(o.orderStatus)).map((o) => o.email.toLowerCase()));
  const allCustomers = Object.values(allOrdersByEmail);
  const repeatRate = allCustomers.length > 0 ? (allCustomers.filter((c) => c > 1).length / allCustomers.length) * 100 : 0;

  // Alerts (always across all current live data)
  const liveOrders = allOrders.filter((o) => !UNPAID_STATUSES.includes(o.orderStatus));
  const alerts: { severity: 'error' | 'warning' | 'info'; title: string; text: string }[] = [
    ...artworks
      .filter(({ stock }) => stock <= 2)
      .map(({ title, stock }) =>
        stock > 0
          ? { severity: 'warning' as const, title: `Low stock: ${title}`, text: `Only ${stock} left.` }
          : { severity: 'error' as const, title: `Sold out: ${title}`, text: 'Customers cannot buy it now.' }
      ),
    ...liveOrders
      .filter(
        (o) =>
          (o.orderStatus === ORDER_STATUS.PENDING || o.orderStatus === ORDER_STATUS.PROCESSING) &&
          now &&
          +new Date(o.createdAt) < now - 5 * DAY
      )
      .map((o) => ({
        severity: 'error' as const,
        title: 'Late order',
        text: `Order #${orderNumber(o.id)} has been waiting for more than 5 days.`,
      })),
    ...(unpaidOrders.length > 0
      ? [
          {
            severity: 'info' as const,
            title: `${unpaidOrders.length} abandoned ${unpaidOrders.length === 1 ? 'checkout' : 'checkouts'}`,
            text: `${formatRupees(abandonedValue)} left unpaid in this period.`,
          },
        ]
      : []),
  ];

  // Painting performance
  const artworkStats = new Map<
    string,
    { id: string; title: string; category: string; units: number; revenuePaise: number; finishes: Record<string, number> }
  >();
  const categoryRevenue: Record<string, number> = {};
  const finishCounts: Record<string, number> = {};

  for (const order of paidOrders) {
    for (const item of order.items) {
      const key = item.title;
      const entry = artworkStats.get(key) ?? {
        id: item.title,
        title: item.title,
        category: item.category,
        units: 0,
        revenuePaise: 0,
        finishes: {},
      };
      entry.units += item.quantity;
      entry.revenuePaise += toPaise(item.unitPrice) * item.quantity;
      if (item.finish) {
        entry.finishes[item.finish] = (entry.finishes[item.finish] ?? 0) + item.quantity;
        finishCounts[item.finish] = (finishCounts[item.finish] ?? 0) + item.quantity;
      }
      artworkStats.set(key, entry);
      categoryRevenue[item.category] = (categoryRevenue[item.category] ?? 0) + toPaise(item.unitPrice) * item.quantity;
    }
  }
  const topPaintings = [...artworkStats.values()].sort((a, b) => b.revenuePaise - a.revenuePaise);
  const soldTitles = new Set(topPaintings.map((p) => p.title.toLowerCase()));
  const slowStock = artworks
    .filter((a) => a.stock > 0 && !soldTitles.has(a.title.toLowerCase()))
    .sort((a, b) => b.stock * b.price - a.stock * a.price);
  const slowStockValue = toRupees(slowStock.reduce((sum, a) => sum + toPaise(a.price) * a.stock, 0));

  // Geography
  const stateMap = new Map<string, { state: string; orders: number; revenuePaise: number }>();
  for (const order of paidOrders) {
    const st = extractState(order);
    const entry = stateMap.get(st) ?? { state: st, orders: 0, revenuePaise: 0 };
    entry.orders += 1;
    entry.revenuePaise += toPaise(netRevenue(order));
    stateMap.set(st, entry);
  }
  const topStates = [...stateMap.values()].sort((a, b) => b.revenuePaise - a.revenuePaise);

  // Traffic sources (UTM / referrer)
  const ordersBySource = countBy(paidOrders.map((o) => o.source || 'direct'));
  const sourceKeys = new Set([...Object.keys(growth?.viewsBySource ?? {}), ...Object.keys(ordersBySource)]);
  const sources = [...sourceKeys]
    .map((source) => ({
      source,
      views: growth?.viewsBySource?.[source] ?? 0,
      orders: ordersBySource[source] ?? 0,
    }))
    .sort((a, b) => b.orders - a.orders || b.views - a.views);

  // Best day & hour (IST)
  const weekdayCounts = Array(7).fill(0) as number[];
  const hourCounts = Array(24).fill(0) as number[];
  for (const order of paidOrders) {
    const ist = new Date(new Date(order.createdAt).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    weekdayCounts[ist.getDay()] += 1;
    hourCounts[ist.getHours()] += 1;
  }
  const peakHourIndex = hourCounts.indexOf(Math.max(...hourCounts));
  const peakHourLabel =
    hourCounts[peakHourIndex] > 0
      ? `${peakHourIndex % 12 || 12}:00 ${peakHourIndex < 12 ? 'AM' : 'PM'} – ${(peakHourIndex + 1) % 12 || 12}:00 ${(peakHourIndex + 1) % 24 < 12 ? 'AM' : 'PM'} IST`
      : 'Not enough orders yet';

  // Returns, refunds & cancellations
  const cancelledOrders = orders.filter((o) => o.orderStatus === ORDER_STATUS.CANCELLED);
  const returnOrders = orders.filter((o) => o.returnRequests.length > 0);
  const refundedSum = toRupees(orders.reduce((sum, o) => sum + toPaise(refundedTotal(o)), 0));
  const cancelReasons = Object.entries(countBy(cancelledOrders.map((o) => o.cancelReason || 'Not specified'))).sort(
    ([, a], [, b]) => b - a
  );
  const carriers = Object.entries(
    countBy(liveOrders.filter((o) => DISPATCHED_STATUSES.includes(o.orderStatus)).flatMap((o) => o.shipments[0]?.courierPartner || []))
  );

  // Custom order breakdown
  const customByStatus = Object.entries(countBy(customOrders.map((c) => c.status)));
  const customByKind = Object.entries(countBy(customOrders.map((c) => c.kind)));

  // Funnel
  const funnelSteps = [
    { label: 'Product views', value: growth?.views ?? 0 },
    { label: 'Added to bag', value: growth?.addToCart ?? 0 },
    { label: 'Checkouts started', value: periodOrders.length },
    { label: 'Paid orders', value: periodOrders.filter((o) => isPaid(o.paymentStatus)).length },
  ];
  const funnelMax = Math.max(...funnelSteps.map((s) => s.value), 1);

  const cards = [
    {
      title: 'Net sales',
      value: formatRupees(totalSales),
      delta: period === 0 ? null : pctDelta(totalSales, prevSales),
      text: `${period === 0 ? 'All time' : `Last ${period} days`} (after refunds)`,
      icon: CurrencyRupee,
      color: 'primary.main',
    },
    {
      title: 'Orders',
      value: String(orders.length),
      delta: period === 0 ? null : pctDelta(orders.length, prevOrders.length),
      text: `${liveOrders.filter((o) => o.orderStatus === ORDER_STATUS.PENDING).length} pending now`,
      icon: ReceiptLong,
      color: 'info.main',
    },
    {
      title: 'Avg order',
      value: formatRupees(Math.round(aov)),
      delta: period === 0 ? null : pctDelta(aov, prevAov),
      text: `${paidOrders.length} paid orders`,
      icon: Palette,
      color: 'secondary.dark',
    },
    {
      title: 'Customers',
      value: String(uniqueCustomers),
      delta: period === 0 ? null : pctDelta(uniqueCustomers, prevCustomers),
      text: `${repeatRate.toFixed(1)}% repeat rate`,
      icon: Group,
      color: 'success.main',
    },
    {
      title: 'Abandoned',
      value: formatRupees(abandonedValue),
      delta: null,
      text: `${unpaidOrders.length} unpaid checkouts`,
      icon: PendingActions,
      color: '#7a5ea8',
    },
  ];

  return (
    <>
      <AdminPageHeader title="Analytics & Overview" text="Track revenue, top paintings, buyer hotspots and checkout funnel.">
        <ToggleButtonGroup
          size="small"
          exclusive
          value={period}
          onChange={(_, value: Period | null) => value !== null && setPeriod(value)}
          aria-label="Period"
        >
          {PERIODS.map((p) => (
            <ToggleButton key={p} value={p} sx={{ px: 1.5 }}>
              {p === 0 ? 'All' : `${p}d`}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </AdminPageHeader>

      {ordersError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Sales and orders could not be loaded. Please refresh the page.
        </Alert>
      )}

      {/* KPI Row */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {cards.map(({ title, value, delta, text, icon: Icon, color }) => (
          <Grid key={title} size={{ xs: 6, lg: 'grow' }}>
            <Card sx={{ p: 2, height: '100%' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.875rem' }}>{title}</Typography>
                <Avatar variant="rounded" sx={{ bgcolor: color, color: '#fff', width: 32, height: 32 }}>
                  <Icon fontSize="small" />
                </Avatar>
              </Stack>
              <Typography variant="h4" component="p" sx={{ mt: 1 }}>
                {ordersLoading ? <Skeleton width="60%" /> : value}
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 0.25, flexWrap: 'wrap' }}>
                {delta !== null && (
                  <Chip
                    size="small"
                    icon={delta >= 0 ? <TrendingUp /> : <TrendingDown />}
                    label={`${delta >= 0 ? '+' : ''}${delta}%`}
                    color={delta >= 0 ? 'success' : 'error'}
                    sx={{ height: 22 }}
                  />
                )}
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                  {text}
                </Typography>
              </Stack>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Tabs value={tab} onChange={(_, value: TabKey) => setTab(value)} sx={{ mb: 2 }} aria-label="Analytics sections">
        <Tab value="overview" label="Overview" />
        <Tab value="paintings" label="Paintings" />
        <Tab value="growth" label="Growth & Funnel" />
      </Tabs>

      {tab === 'overview' && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <SalesChart orders={paidOrders} now={now} period={period === 0 ? 30 : period} isLoading={ordersLoading} />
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
              <LatestOrders orders={liveOrders.slice(0, 6)} isLoading={ordersLoading} />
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
          <Grid size={{ xs: 12, md: 6 }}>
            <Panel title="Couriers">
              {carriers.length === 0 ? (
                <Typography sx={{ color: 'text.secondary' }}>No parcels sent yet.</Typography>
              ) : (
                carriers.map(([carrier, count]) => <Fact key={carrier} name={carrier} value={`${count} shipments`} />)
              )}
            </Panel>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Panel title="Quick links">
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button component={NextLink} href="/dashboard/artworks" variant="contained" startIcon={<Palette />}>
                  Products
                </Button>
                <Button component={NextLink} href="/dashboard/orders" variant="outlined" startIcon={<ShoppingBag />}>
                  Orders
                </Button>
                <Button component={NextLink} href="/dashboard/orders?status=Unpaid" variant="outlined">
                  Recover unpaid
                </Button>
              </Stack>
            </Panel>
          </Grid>
        </Grid>
      )}

      {tab === 'paintings' && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Panel title="Top-selling paintings">
              {topPaintings.length === 0 ? (
                <Typography sx={{ color: 'text.secondary' }}>No paid painting sales in this period.</Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Painting</TableCell>
                        <TableCell>Category</TableCell>
                        <TableCell>Top option</TableCell>
                        <TableCell align="right">Sold</TableCell>
                        <TableCell align="right">Views</TableCell>
                        <TableCell align="right">Revenue</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {topPaintings.slice(0, 12).map((item) => {
                        const matchedArtwork = artworks.find((a) => a.title.toLowerCase() === item.title.toLowerCase());
                        const topFinish = Object.entries(item.finishes).sort(([, a], [, b]) => b - a)[0]?.[0] ?? '—';
                        const views = matchedArtwork ? growth?.viewsByArtwork?.[matchedArtwork.id] ?? 0 : 0;
                        return (
                          <TableRow key={item.id} hover>
                            <TableCell sx={{ fontWeight: 600 }}>{item.title}</TableCell>
                            <TableCell>{item.category}</TableCell>
                            <TableCell>{topFinish}</TableCell>
                            <TableCell align="right">{item.units}</TableCell>
                            <TableCell align="right">{views}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {formatRupees(toRupees(item.revenuePaise))}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Panel>
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={2}>
              <Panel title="Revenue by category">
                {Object.keys(categoryRevenue).length === 0 ? (
                  <Typography sx={{ color: 'text.secondary' }}>No category sales yet.</Typography>
                ) : (
                  <BarChart
                    height={220}
                    hideLegend
                    borderRadius={4}
                    margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
                    xAxis={[{ scaleType: 'band', data: Object.keys(categoryRevenue) }]}
                    yAxis={[{ width: 58, valueFormatter: (v: number) => formatRupees(v) }]}
                    series={[{ data: Object.values(categoryRevenue).map(toRupees), color: '#a8231b' }]}
                  />
                )}
              </Panel>
              <Panel title="Popular options / finishes">
                {Object.keys(finishCounts).length === 0 ? (
                  <Typography sx={{ color: 'text.secondary' }}>No option data yet.</Typography>
                ) : (
                  Object.entries(finishCounts)
                    .sort(([, a], [, b]) => b - a)
                    .map(([name, count]) => <Fact key={name} name={name} value={`${count} pcs`} />)
                )}
              </Panel>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Panel
              title="Slow-moving stock (0 sales in period)"
              side={<Chip size="small" color="warning" label={`Value tied up: ${formatRupees(slowStockValue)}`} />}
            >
              {slowStock.length === 0 ? (
                <Typography sx={{ color: 'text.secondary' }}>Every in-stock painting sold in this period!</Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Painting</TableCell>
                        <TableCell>Category</TableCell>
                        <TableCell align="right">Stock</TableCell>
                        <TableCell align="right">Views</TableCell>
                        <TableCell align="right">Added to bag</TableCell>
                        <TableCell align="right">Value tied up</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {slowStock.map((art) => (
                        <TableRow key={art.id} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{art.title}</TableCell>
                          <TableCell>{art.category}</TableCell>
                          <TableCell align="right">{art.stock}</TableCell>
                          <TableCell align="right">{growth?.viewsByArtwork?.[art.id] ?? 0}</TableCell>
                          <TableCell align="right">{growth?.cartsByArtwork?.[art.id] ?? 0}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatRupees(art.stock * art.price)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Panel>
          </Grid>
        </Grid>
      )}

      {tab === 'growth' && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <Panel title="Conversion funnel">
              <Stack spacing={1.5}>
                {funnelSteps.map((step, i) => {
                  const prevVal = i > 0 ? funnelSteps[i - 1].value : step.value;
                  const rate = i > 0 && prevVal > 0 ? Math.round((step.value / prevVal) * 100) : null;
                  return (
                    <Box key={step.label}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography sx={{ fontWeight: 600 }}>{step.label}</Typography>
                        <Typography sx={{ fontWeight: 700 }}>
                          {step.value}
                          {rate !== null && (
                            <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500, ml: 1 }}>
                              ({rate}%)
                            </Box>
                          )}
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={Math.min(100, (step.value / funnelMax) * 100)}
                        sx={{ height: 10, borderRadius: 4 }}
                      />
                    </Box>
                  );
                })}
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Product views and add-to-bag tracking started with this update — data fills in live as shoppers browse.
                </Typography>
              </Stack>
            </Panel>
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <Panel title="Best day & time to sell (IST)" side={<Chip size="small" label={`Peak: ${peakHourLabel}`} />}>
              <BarChart
                height={220}
                hideLegend
                borderRadius={4}
                margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
                xAxis={[{ scaleType: 'band', data: WEEKDAYS }]}
                yAxis={[{ width: 32, min: 0 }]}
                series={[{ data: weekdayCounts, label: 'Orders', color: '#7e1d17' }]}
              />
            </Panel>
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <Panel title="Top states by revenue">
              {topStates.length === 0 ? (
                <Typography sx={{ color: 'text.secondary' }}>No paid orders in this period.</Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>State</TableCell>
                        <TableCell align="right">Orders</TableCell>
                        <TableCell align="right">Revenue</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {topStates.slice(0, 10).map((row) => (
                        <TableRow key={row.state} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{row.state}</TableCell>
                          <TableCell align="right">{row.orders}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatRupees(toRupees(row.revenuePaise))}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Panel>
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <Panel title="Traffic sources (UTM / referrer)">
              {sources.length === 0 ? (
                <Typography sx={{ color: 'text.secondary' }}>
                  Share links like <code>?utm_source=instagram</code> to track which reels drive sales.
                </Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Source</TableCell>
                        <TableCell align="right">Views</TableCell>
                        <TableCell align="right">Paid orders</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {sources.slice(0, 10).map((row) => (
                        <TableRow key={row.source} hover>
                          <TableCell sx={{ fontWeight: 600, textTransform: 'capitalize' }}>{row.source}</TableCell>
                          <TableCell align="right">{row.views}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {row.orders}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Panel>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Panel title="Returns & cancellations">
              <Fact name="Return rate" value={orders.length ? `${((returnOrders.length / orders.length) * 100).toFixed(1)}%` : '0%'} />
              <Fact name="Total refunded" value={formatRupees(refundedSum)} />
              <Fact name="Cancelled orders" value={String(cancelledOrders.length)} />
              {cancelReasons.length > 0 && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
                    Top cancel reasons
                  </Typography>
                  {cancelReasons.slice(0, 5).map(([reason, count]) => (
                    <Fact key={reason} name={reason} value={String(count)} />
                  ))}
                </Box>
              )}
            </Panel>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Panel title="Custom order demand">
              {customOrders.length === 0 ? (
                <Typography sx={{ color: 'text.secondary' }}>No custom order requests yet.</Typography>
              ) : (
                <Stack spacing={1}>
                  {customByStatus.map(([status, count]) => (
                    <Fact key={status} name={`Status: ${status}`} value={String(count)} />
                  ))}
                  {customByKind.map(([kind, count]) => (
                    <Fact key={kind} name={kind} value={`${count} requests`} />
                  ))}
                </Stack>
              )}
            </Panel>
          </Grid>
        </Grid>
      )}
    </>
  );
}

function Panel({ title, side, children }: { title: string; side?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card component="section" sx={{ p: 2, height: '100%' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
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
    <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', py: 0.5 }}>
      <Typography sx={{ color: 'text.secondary' }}>{name}</Typography>
      <Typography sx={{ fontWeight: 700, textAlign: 'right' }}>{value}</Typography>
    </Stack>
  );
}

function SalesChart({ orders, now, period, isLoading }: { orders: Order[]; now: number; period: number; isLoading: boolean }) {
  const byDay: Record<number, number> = {};
  for (const order of orders) {
    const day = indianDay(new Date(order.createdAt));
    byDay[day] = (byDay[day] ?? 0) + netRevenue(order);
  }
  const days = Array.from({ length: period }, (_, i) => new Date(now - (period - 1 - i) * DAY));
  const amounts = days.map((day) => byDay[indianDay(day)] ?? 0);

  return (
    <Panel title={`${formatRupees(amounts.reduce((sum, amount) => sum + amount, 0))} in ${period} days`}>
      {isLoading ? (
        <Skeleton variant="rounded" height={250} />
      ) : !now ? (
        <Typography sx={{ color: 'text.secondary' }}>There are no sales to show.</Typography>
      ) : (
        <BarChart
          height={250}
          hideLegend
          borderRadius={4}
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
          height={210}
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
