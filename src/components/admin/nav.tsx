import AccountCircle from '@mui/icons-material/AccountCircle';
import AssignmentReturn from '@mui/icons-material/AssignmentReturn';
import Brush from '@mui/icons-material/Brush';
import Dashboard from '@mui/icons-material/Dashboard';
import Group from '@mui/icons-material/Group';
import LocalShipping from '@mui/icons-material/LocalShipping';
import Movie from '@mui/icons-material/Movie';
import Palette from '@mui/icons-material/Palette';
import ShoppingBag from '@mui/icons-material/ShoppingBag';

const EVERYONE = ['ADMIN', 'MANAGER', 'STAFF'];
const MANAGERS = ['ADMIN', 'MANAGER'];
const ADMINS = ['ADMIN'];

/** Every page of the dashboard, and who sees it in the menu. */
export const NAV_GROUPS = [
  {
    title: 'Shop',
    links: [
      { href: '/dashboard', label: 'Overview', icon: Dashboard, roles: EVERYONE },
      { href: '/dashboard/artworks', label: 'Products', icon: Palette, roles: MANAGERS },
      { href: '/dashboard/reels', label: 'Videos', icon: Movie, roles: EVERYONE },
    ],
  },
  {
    title: 'Orders',
    links: [
      { href: '/dashboard/orders', label: 'Orders', icon: ShoppingBag, roles: MANAGERS },
      { href: '/dashboard/custom-orders', label: 'Custom orders', icon: Brush, roles: ADMINS },
      { href: '/dashboard/shipments', label: 'Shipments', icon: LocalShipping, roles: EVERYONE },
      { href: '/dashboard/returns', label: 'Returns', icon: AssignmentReturn, roles: ADMINS },
    ],
  },
  {
    title: 'Account',
    links: [
      { href: '/dashboard/users', label: 'Users & roles', icon: Group, roles: ADMINS },
      { href: '/dashboard/profile', label: 'Profile', icon: AccountCircle, roles: EVERYONE },
    ],
  },
];

export const navGroupsFor = (role: string) =>
  NAV_GROUPS.map((group) => ({ ...group, links: group.links.filter(({ roles }) => roles.includes(role)) })).filter(
    ({ links }) => links.length > 0
  );
