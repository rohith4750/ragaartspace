'use client';

import React, { useEffect, useState } from 'react';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBagOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useNotify } from '@/components/providers/NotifyProvider';
import QuantityPicker from '@/components/ui/QuantityPicker';
import { formatRupees } from '@/lib/money';
import { trackEvent } from '@/lib/track';
import { quantityLeft, useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';
import { Artwork } from '@/types';

export default function AddToCartButton({ artwork }: { artwork: Artwork }) {
  const { cartItems, addToCart, toggleCart } = useCart();
  const { items: wishlistItems, toggleWishlist } = useWishlist();
  const notify = useNotify();
  const [chosenQuantity, setChosenQuantity] = useState(1);
  const [finish, setFinish] = useState(artwork.choices[0] ?? null);

  useEffect(() => {
    trackEvent('view', artwork.id);
  }, [artwork.id]);

  const isSoldOut = artwork.stock <= 0;
  const isInBag = cartItems.some(
    (item) => item.artwork.id === artwork.id && item.finish === finish
  );
  // What is already in the bag, whatever was chosen, counts towards the stock.
  const left = quantityLeft(cartItems, artwork);
  const quantity = Math.max(Math.min(chosenQuantity, left), 1);
  const isAllInBag = !isSoldOut && left === 0;
  const isWishlisted = wishlistItems.some((item) => item.id === artwork.id);

  const handleWishlist = () => {
    toggleWishlist(artwork);
    notify(isWishlisted ? 'Removed from your wishlist' : 'Saved to your wishlist', isWishlisted ? 'info' : 'success');
  };

  const bagButton = isSoldOut ? (
    <Button variant="contained" size="large" disabled className="flex-1">
      Sold out
    </Button>
  ) : isAllInBag || isInBag ? (
    <Button
      variant="contained"
      size="large"
      onClick={() => toggleCart(true)}
      endIcon={<ArrowForwardIcon />}
      className="flex-1"
    >
      Go to your bag
    </Button>
  ) : (
    <Button
      variant="contained"
      size="large"
      onClick={() => {
        trackEvent('add_to_cart', artwork.id);
        addToCart(artwork, quantity, finish);
      }}
      startIcon={<ShoppingBagIcon />}
      className="flex-1"
    >
      Add to bag
    </Button>
  );

  return (
    <div className="mt-4 space-y-4">
      {/* Choices, such as the finish of a canvas */}
      {artwork.choices.length > 0 && (
        <div>
          <Typography id="choices" sx={{ mb: 0.75, fontWeight: 600 }}>
            Choose an option
          </Typography>
          <ToggleButtonGroup
            exclusive
            color="primary"
            value={finish}
            // Tapping the chosen one again keeps it.
            onChange={(_, choice: string | null) => choice !== null && setFinish(choice)}
            aria-labelledby="choices"
            sx={{ flexWrap: 'wrap', gap: 1 }}
          >
            {artwork.choices.map((choice) => (
              <ToggleButton
                key={choice}
                value={choice}
                sx={{
                  minHeight: 44,
                  px: 2,
                  bgcolor: 'background.paper',
                  '&.MuiToggleButtonGroup-grouped': {
                    m: 0,
                    borderRadius: 999,
                    border: '1.5px solid',
                    borderColor: 'divider',
                    color: 'text.primary',
                  },
                  '&.MuiToggleButtonGroup-grouped.Mui-selected': {
                    borderColor: 'primary.main',
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': { bgcolor: 'primary.dark' },
                  },
                }}
              >
                {choice}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </div>
      )}

      {isAllInBag && !isInBag && (
        <Alert severity="info" role="status">
          Your bag already has every piece we have left, with another option. To switch, remove it
          from your bag first.
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {!isSoldOut && (
          <QuantityPicker quantity={quantity} canAdd={quantity < left} onChange={setChosenQuantity} />
        )}
        {/* On a tablet the button has its own row. */}
        <div className="flex max-lg:order-last max-lg:basis-full max-md:hidden lg:flex-1">{bagButton}</div>
        <Button
          size="large"
          variant={isWishlisted ? 'contained' : 'outlined'}
          color={isWishlisted ? 'secondary' : 'inherit'}
          onClick={handleWishlist}
          aria-pressed={isWishlisted}
          startIcon={isWishlisted ? <FavoriteIcon color="primary" /> : <FavoriteBorderIcon />}
          className="max-lg:flex-1"
        >
          {isWishlisted ? 'Saved' : 'Save'}
        </Button>
      </div>

      {/* On a phone the price and the button are always in reach. */}
      <Paper
        square
        elevation={8}
        className="fixed inset-x-0 bottom-0 z-40 !m-0 flex h-[calc(4.25rem+env(safe-area-inset-bottom))] items-center gap-4 px-4 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <Typography component="span" sx={{ fontSize: '1.25rem', fontWeight: 700 }}>
          {formatRupees(artwork.price)}
        </Typography>
        {bagButton}
      </Paper>
    </div>
  );
}
