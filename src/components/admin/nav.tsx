import AccountCircle from '@mui/icons-material/AccountCircle';
import AssignmentReturn from '@mui/icons-material/AssignmentReturn';
import Brush from '@mui/icons-material/Brush';
import Dashboard from '@mui/icons-material/Dashboard';
import Group from '@mui/icons-material/Group';
import History from '@mui/icons-material/History';
import Hub from '@mui/icons-material/Hub';
import LocalOffer from '@mui/icons-material/LocalOffer';
import LocalShipping from '@mui/icons-material/LocalShipping';
import Movie from '@mui/icons-material/Movie';
import Palette from '@mui/icons-material/Palette';
import Payments from '@mui/icons-material/Payments';
import Settings from '@mui/icons-material/Settings';
import ShoppingBag from '@mui/icons-material/ShoppingBag';
import { canOpen } from '@/lib/roles';


/** The menu of the dashboard. Who sees what is in lib/roles.ts. */
const NAV_GROUPS = [
  {
    title: 'Shop',
    links: [
      { href: '/dashboard', label: 'Overview', icon: Dashboard },
      { href: '/dashboard/artworks', label: 'Products', icon: Palette },
      { href: '/dashboard/coupons', label: 'Coupons', icon: LocalOffer },
      { href: '/dashboard/reels', label: 'Videos', icon: Movie },
    ],
  },
  {
    title: 'Orders',
    links: [
      { href: '/dashboard/orders', label: 'Orders', icon: ShoppingBag },
      { href: '/dashboard/custom-orders', label: 'Custom orders', icon: Brush },
      { href: '/dashboard/shipments', label: 'Shipments', icon: LocalShipping },
      { href: '/dashboard/couriers', label: 'Couriers', icon: Hub },
      { href: '/dashboard/returns', label: 'Returns', icon: AssignmentReturn },
      { href: '/dashboard/payments', label: 'Payments', icon: Payments },
    ],
  },
  {
    title: 'Account',
    links: [
      { href: '/dashboard/users', label: 'Users & roles', icon: Group },
      { href: '/dashboard/settings', label: 'Shop settings', icon: Settings },
      { href: '/dashboard/audit', label: 'Audit log', icon: History },
      { href: '/dashboard/profile', label: 'Profile', icon: AccountCircle },
    ],
  },
];

export const navGroupsFor = (role: string) =>
  NAV_GROUPS.map((group) => ({ ...group, links: group.links.filter(({ href }) => canOpen(href, role)) })).filter(
    ({ links }) => links.length > 0
  );
