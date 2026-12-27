'use client';

import React, { useEffect, useState } from 'react';
import { signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import Logout from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import Storefront from '@mui/icons-material/Storefront';
import AccountCircle from '@mui/icons-material/AccountCircle';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import NewCount from '@/app/dashboard/custom-orders/NewCount';
import NextLink from '@/components/ui/NextLink';
import { hasRole, MANAGERS } from '@/lib/roles';
import { IS_ADMIN_ONLY, shopLink } from '@/lib/site';
import { navGroupsFor } from './nav';
import NotificationBell from './NotificationBell';
import SearchDialog from './SearchDialog';

const MENU_WIDTH = 220;
const BAR_HEIGHT = 52;
const BOTTOM_LINKS = ['/dashboard', '/dashboard/artworks', '/dashboard/orders', '/dashboard/shipments'];

interface Props {
  user: { name: string; email: string; role: string };
  children: React.ReactNode;
}

/** The menu and bars around every page of the dashboard. */
export default function DashboardShell({ user, children }: Props) {
  const pathname = usePathname() ?? '';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [userAnchor, setUserAnchor] = useState<HTMLElement | null>(null);

  const groups = navGroupsFor(user.role);
  const isCurrent = (href: string) => (href === '/dashboard' ? pathname === href : pathname.startsWith(href));
  const bottomLinks = groups.flatMap(({ links }) => links).filter(({ href }) => BOTTOM_LINKS.includes(href));
  const closeUserMenu = () => setUserAnchor(null);

  useEffect(() => {
    const openSearch = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      setIsSearchOpen(true);
    };
    window.addEventListener('keydown', openSearch);
    return () => window.removeEventListener('keydown', openSearch);
  }, []);

  const menu = (
    <Stack component="nav" aria-label="Dashboard" sx={{ height: '100%' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 2, minHeight: BAR_HEIGHT, flexShrink: 0 }}>
        <Avatar src="/images/logo.jpg" alt="" sx={{ width: 28, height: 28 }} />
        <Typography variant="h6" component="span">
          Raaga{' '}
          <Box component="span" sx={{ color: 'secondary.main' }}>
            Control
          </Box>
        </Typography>
      </Stack>
      <Divider sx={{ borderColor: 'rgb(255 246 230 / 0.15)' }} />
      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1.5, pb: 2 }}>
        {groups.map(({ title, links }) => (
          <List
            key={title}
            dense
            subheader={
              <ListSubheader disableSticky sx={{ bgcolor: 'transparent', color: 'rgb(255 246 230 / 0.65)', px: 1.5, lineHeight: '28px' }}>
                {title}
              </ListSubheader>
            }
          >
            {links.map(({ href, label, icon: Icon }) => (
              <ListItem key={href} disablePadding sx={{ mb: 0.25 }}>
                <ListItemButton
                  component={NextLink}
                  href={href}
                  selected={isCurrent(href)}
                  aria-current={isCurrent(href) ? 'page' : undefined}
                  onClick={() => setIsMenuOpen(false)}
                  sx={{
                    borderRadius: 1,
                    minHeight: 36,
                    px: 1.5,
                    '&:hover': { bgcolor: 'rgb(255 246 230 / 0.1)' },
                    '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'primary.main' },
                  }}
                >
                  <ListItemIcon sx={{ color: 'secondary.main', minWidth: 32 }}>
                    <Icon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary={label} slotProps={{ primary: { noWrap: true, sx: { fontSize: '0.9rem' } } }} />
                  {href === '/dashboard/custom-orders' && <NewCount />}
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        ))}
      </Box>
    </Stack>
  );
  const menuPaper = { width: MENU_WIDTH, bgcolor: 'text.primary', color: 'primary.contrastText', border: 0 };

  return (
    <Box sx={{ minHeight: '100vh', width: '100%' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          left: { xs: 0, lg: MENU_WIDTH },
          right: 0,
          width: 'auto',
          '@media print': { display: 'none' },
        }}
      >
        <Toolbar sx={{ gap: 1, minHeight: { xs: BAR_HEIGHT, sm: BAR_HEIGHT }, px: { xs: 2, sm: 2 } }}>
          <IconButton
            edge="start"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu"
            sx={{ display: { lg: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setIsSearchOpen(true)}
            startIcon={<SearchIcon />}
            sx={{
              borderColor: 'divider',
              borderWidth: 1,
              color: 'text.secondary',
              fontWeight: 500,
              justifyContent: 'flex-start',
              width: { xs: 'auto', sm: 340 },
            }}
          >
            Search
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' }, ml: 'auto', fontSize: '0.8125rem' }}>
              Ctrl K
            </Box>
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          {hasRole(user.role, MANAGERS) && <NotificationBell role={user.role} />}
          <Tooltip title="Your account">
            <IconButton
              onClick={(e) => setUserAnchor(e.currentTarget)}
              aria-label="Your account"
              aria-haspopup="menu"
            >
              <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.main', fontSize: '1rem' }}>
                {user.name.charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Menu anchorEl={userAnchor} open={!!userAnchor} onClose={closeUserMenu}>
        <MenuItem disabled sx={{ display: 'block', '&.Mui-disabled': { opacity: 1 } }}>
          <Typography sx={{ fontWeight: 700 }}>{user.name}</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {user.email}
          </Typography>
          <Typography variant="caption">{user.role}</Typography>
        </MenuItem>
        <Divider component="li" />
        <MenuItem component={NextLink} href="/dashboard/profile" onClick={closeUserMenu}>
          <ListItemIcon>
            <AccountCircle fontSize="small" />
          </ListItemIcon>
          Profile
        </MenuItem>
        <MenuItem component={NextLink} href={shopLink('/')} onClick={closeUserMenu}>
          <ListItemIcon>
            <Storefront fontSize="small" />
          </ListItemIcon>
          Go to the shop
        </MenuItem>
        <MenuItem onClick={() => signOut({ callbackUrl: IS_ADMIN_ONLY ? '/admin/login' : '/' })}>
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          Log out
        </MenuItem>
      </Menu>

      <Drawer
        variant="permanent"
        sx={{ display: { xs: 'none', lg: 'block' }, '@media print': { display: 'none' } }}
        slotProps={{ paper: { sx: menuPaper } }}
      >
        {menu}
      </Drawer>
      <Drawer
        open={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        sx={{ display: { lg: 'none' }, '@media print': { display: 'none' } }}
        slotProps={{ paper: { sx: menuPaper } }}
      >
        {menu}
      </Drawer>

      <Box
        sx={{
          ml: { lg: `${MENU_WIDTH}px` },
          pt: `${BAR_HEIGHT}px`,
          pb: { xs: 9, md: 2 },
          '@media print': { ml: 0, pt: 0, pb: 0 },
        }}
      >
        <Box sx={{ maxWidth: 1680, mx: 'auto', p: { xs: 2, md: 3 }, '@media print': { maxWidth: 'none', p: 0 } }}>{children}</Box>
      </Box>

      <Paper
        component="nav"
        aria-label="Main pages"
        square
        elevation={8}
        sx={{
          display: { md: 'none' },
          position: 'fixed',
          insetInline: 0,
          bottom: 0,
          zIndex: 'appBar',
          pb: 'env(safe-area-inset-bottom)',
          '@media print': { display: 'none' },
        }}
      >
        <BottomNavigation showLabels value={bottomLinks.find(({ href }) => isCurrent(href))?.href ?? false}>
          {bottomLinks.map(({ href, label, icon: Icon }) => (
            <BottomNavigationAction
              key={href}
              component={NextLink}
              href={href}
              value={href}
              label={label}
              icon={<Icon />}
              sx={{ minWidth: 0 }}
            />
          ))}
        </BottomNavigation>
      </Paper>

      <SearchDialog isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} role={user.role} />
    </Box>
  );
}
