'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ArrowForward from '@mui/icons-material/ArrowForward';
import Close from '@mui/icons-material/Close';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Empty from '@/components/ui/Empty';
import Photo from '@/components/ui/Photo';
import QuantityPicker from '@/components/ui/QuantityPicker';
import Sheet from '@/components/ui/Sheet';
import { formatRupees } from '@/lib/money';
import { bagTotal, quantityLeft, useCart } from '@/store/useCart';

export default function CartDrawer() {
  const router = useRouter();
  const { cartItems, isOpen, toggleCart, updateQuantity, removeFromCart } = useCart();
  const close = () => toggleCart(false);

  const handleCheckoutClick = () => {
    close();
    router.push('/checkout');
  };

  return (
    <Sheet isOpen={isOpen} onClose={close} label="Shopping bag" side="right" className="bg-paper text-ink">
      <div className="flex h-(--bar) shrink-0 items-center justify-between bg-floor pl-4 pr-2 text-rice [--focus:var(--turmeric)]">
        <Typography variant="h5" component="h2">
          Your bag
        </Typography>
        <IconButton color="inherit" onClick={close} aria-label="Close bag">
          <Close />
        </IconButton>
      </div>

      {cartItems.length === 0 ? (
        <div className="flex flex-1 items-center overflow-y-auto">
          <Empty title="Your bag is empty" text="Find a piece you love, and add it here." muggu={4}>
            <Button variant="contained" component={Link} href="/shop" onClick={close}>
              Go to the shop
            </Button>
          </Empty>
        </div>
      ) : (
        <>
          <List disablePadding className="flex-1 overflow-y-auto overscroll-contain">
            {cartItems.map((item) => (
              <ListItem
                key={`${item.artwork.id}-${item.finish}`}
                divider
                sx={{ gap: 1.75, py: 2, alignItems: 'flex-start' }}
              >
                <Link href={`/artworks/${item.artwork.id}`} onClick={close} className="shrink-0">
                  <Photo
                    src={item.artwork.imageUrl}
                    alt={item.artwork.title}
                    sizes="6rem"
                    className="h-24 w-20 rounded-2xl bg-rice object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3">
                    <Typography component="h3" sx={{ fontWeight: 600, lineHeight: 1.375 }}>
                      {item.artwork.title}
                    </Typography>
                    <Typography component="span" sx={{ flexShrink: 0, fontWeight: 700 }}>
                      {formatRupees(item.artwork.price * item.quantity)}
                    </Typography>
                  </div>
                  <Typography variant="body2" color="textSecondary">
                    {[item.finish, item.artwork.dimensions].filter(Boolean).join(', ')}
                  </Typography>
                  <div className="mt-1.5 flex items-center justify-between">
                    <QuantityPicker
                      quantity={item.quantity}
                      canAdd={quantityLeft(cartItems, item.artwork) > 0}
                      onChange={(quantity) => updateQuantity(item.artwork.id, item.finish, quantity)}
                    />
                    <IconButton
                      edge="end"
                      onClick={() => removeFromCart(item.artwork.id, item.finish)}
                      aria-label="Remove item"
                    >
                      <DeleteOutlined />
                    </IconButton>
                  </div>
                </div>
              </ListItem>
            ))}
          </List>

          <Paper square elevation={8} sx={{ flexShrink: 0, p: 2 }}>
            <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', fontWeight: 700 }}>
              <span className="text-lg">Total</span>
              <span className="text-2xl">{formatRupees(bagTotal(cartItems))}</span>
            </Stack>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
              Includes all taxes. Delivery in India is free.
            </Typography>
            <Button variant="contained" size="large" fullWidth endIcon={<ArrowForward />} onClick={handleCheckoutClick}>
              Go to checkout
            </Button>
          </Paper>
        </>
      )}
    </Sheet>
  );
}
