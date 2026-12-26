'use client';

import React, { useState } from 'react';
import NextLink from 'next/link';
import { signOut } from 'next-auth/react';
import Close from '@mui/icons-material/Close';
import Home from '@mui/icons-material/Home';
import Inventory2 from '@mui/icons-material/Inventory2';
import Logout from '@mui/icons-material/Logout';
import Menu from '@mui/icons-material/Menu';
import Settings from '@mui/icons-material/Settings';
import ShoppingBag from '@mui/icons-material/ShoppingBag';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const MENU = [
  { href: '/admin', label: 'Dashboard', icon: Home },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/products', label: 'Products', icon: Inventory2 },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

const PAPER = { width: 256, bgcolor: 'primary.dark', color: 'primary.contrastText' };

export default function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  const links = (
    <List component="nav" aria-label="Admin navigation" sx={{ px: 1 }}>
      {MENU.map(({ href, label, icon: Icon }) => (
        <ListItem key={href} disablePadding>
          <ListItemButton component={NextLink} href={href} onClick={close} sx={{ borderRadius: 1 }}>
            <ListItemIcon sx={{ color: 'secondary.main' }}>
              <Icon />
            </ListItemIcon>
            <ListItemText primary={label} />
          </ListItemButton>
        </ListItem>
      ))}
      <ListItem disablePadding>
        <ListItemButton onClick={() => signOut()} sx={{ borderRadius: 1 }}>
          <ListItemIcon sx={{ color: 'secondary.main' }}>
            <Logout />
          </ListItemIcon>
          <ListItemText primary="Logout" />
        </ListItemButton>
      </ListItem>
    </List>
  );

  return (
    <>
      <IconButton
        onClick={() => setIsOpen(true)}
        aria-label="Open menu"
        sx={{ position: 'absolute', top: 16, left: 16, zIndex: 20, display: { md: 'none' } }}
      >
        <Menu />
      </IconButton>

      <Drawer
        open={isOpen}
        onClose={close}
        sx={{ display: { md: 'none' } }}
        slotProps={{ paper: { sx: PAPER } }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', p: 2 }}>
          <Typography variant="h6" component="h2">
            Admin
          </Typography>
          <IconButton color="inherit" onClick={close} aria-label="Close menu">
            <Close />
          </IconButton>
        </Stack>
        {links}
      </Drawer>

      <Drawer
        variant="permanent"
        sx={{ display: { xs: 'none', md: 'block' }, width: PAPER.width }}
        slotProps={{ paper: { sx: PAPER } }}
      >
        {links}
      </Drawer>
    </>
  );
}
