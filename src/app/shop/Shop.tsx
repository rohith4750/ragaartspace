'use client';

import React, { useState } from 'react';
import Image, { type StaticImageData } from 'next/image';
import { useSearchParams } from 'next/navigation';
import CloseIcon from '@mui/icons-material/Close';
import TuneIcon from '@mui/icons-material/Tune';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import ArtCard from '@/components/gallery/ArtCard';
import { CATEGORY_LOOK } from '@/components/gallery/category-look';
import tenFrames from '@/components/home/photos/ten-frames.webp';
import Empty from '@/components/ui/Empty';
import Muggu from '@/components/ui/Muggu';
import NextLink from '@/components/ui/NextLink';
import Sheet from '@/components/ui/Sheet';
import { CATEGORIES, CATEGORY_TEXT } from '@/lib/shop';
import type { Artwork } from '@/types';
import { Checks, Dropdown } from './Filters';

const PRICES = [
  { label: 'Under ₹500', isIn: (price: number) => price < 500 },
  { label: '₹500 to ₹1,000', isIn: (price: number) => price >= 500 && price <= 1000 },
  { label: '₹1,000 to ₹1,500', isIn: (price: number) => price > 1000 && price <= 1500 },
  { label: 'Above ₹1,500', isIn: (price: number) => price > 1500 },
];

const SORTS: Record<string, (a: Artwork, b: Artwork) => number> = {
  'Newest first': (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
  'Price: low to high': (a, b) => a.price - b.price,
  'Price: high to low': (a, b) => b.price - a.price,
};

/** All products, or null if they could not be loaded. */
export default function Shop({ artworks }: { artworks: Artwork[] | null }) {
  const searchParams = useSearchParams();
  const [prices, setPrices] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState(Object.keys(SORTS)[0]);
  const [areFiltersOpen, setAreFiltersOpen] = useState(false);

  // The address holds the search and the categories, so the menu, the filters and the back
  // button always agree.
  const search = (searchParams.get('search') ?? '').trim();
  const urlCategories = (searchParams.get('category') ?? '').split(',');
  const categories = CATEGORIES.filter((name) => urlCategories.includes(name));

  const setUrlFilter = (name: 'search' | 'category', value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(name, value);
    else params.delete(name);
    window.history.pushState(null, '', params.size > 0 ? `/shop?${params}` : '/shop');
  };

  const clearFilters = () => {
    setPrices([]);
    setSizes([]);
    setInStockOnly(false);
    window.history.pushState(null, '', '/shop');
  };

  const all = artworks ?? [];
  const isAnyOf = (names: readonly string[], value: string) =>
    names.some((name) => name.toLowerCase() === value.toLowerCase());
  const words = search.toLowerCase();
  const shown = all
    .filter(
      (artwork) =>
        [artwork.title, artwork.description, artwork.category, artwork.material, artwork.dimensions]
          .some((text) => text.toLowerCase().includes(words)) &&
        (categories.length === 0 || isAnyOf(categories, artwork.category)) &&
        (prices.length === 0 ||
          PRICES.some(({ label, isIn }) => prices.includes(label) && isIn(artwork.price))) &&
        (sizes.length === 0 || sizes.includes(artwork.dimensions)) &&
        (!inStockOnly || artwork.stock > 0)
    )
    .sort(SORTS[sort]);

  const allSizes = [...new Set(all.map((artwork) => artwork.dimensions).filter(Boolean))].sort();
  const category = categories.length === 1 ? categories[0] : null;
  const isEmptyCategory = category !== null && !all.some((artwork) => isAnyOf([category], artwork.category));
  const filterCount = prices.length + sizes.length + (inStockOnly ? 1 : 0);

  const priceChecks = (
    <Checks title="Price" options={PRICES.map(({ label }) => label)} chosen={prices} onChange={setPrices} />
  );
  const sizeChecks = <Checks title="Size" options={allSizes} chosen={sizes} onChange={setSizes} />;
  const stockCheck = (
    <FormControlLabel
      label="In stock only"
      control={<Checkbox checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />}
    />
  );

  return (
    <>
      <section
        className={`transition-colors duration-500 ${category ? CATEGORY_LOOK[category].color : 'bg-floor text-rice'} [--focus:currentColor]`}
      >
        <div className="wrap items-end justify-between gap-8 pb-4 pt-5 lg:flex lg:pb-6 lg:pt-9">
          <div className="lg:pb-3">
            <Typography variant="h1">{category ?? 'Shop'}</Typography>
            <p className="mt-1 max-w-[30rem] text-[1.0625rem] leading-snug">
              {category ? CATEGORY_TEXT[category] : 'Painted by hand and ready to send.'}
            </p>
          </div>
          <ul className="row-scroll -mx-4 mt-3 scroll-px-2 gap-1 px-2 pt-1 md:gap-1.5 lg:mx-0 lg:mt-0 lg:px-0">
            <li>
              <ButtonBase
                onClick={() => setUrlFilter('category', '')}
                aria-pressed={categories.length === 0}
                className={TAB}
              >
                <TabPhoto isChosen={categories.length === 0} />
                Everything
              </ButtonBase>
            </li>
            {CATEGORIES.map((name) => {
              const isChosen = categories.includes(name);
              return (
                <li key={name}>
                  <ButtonBase
                    onClick={() => setUrlFilter('category', isChosen ? '' : name)}
                    aria-pressed={isChosen}
                    className={TAB}
                  >
                    <TabPhoto isChosen={isChosen} photo={CATEGORY_LOOK[name].photo} />
                    {name}
                  </ButtonBase>
                </li>
              );
            })}
            <li>
              <ButtonBase component={NextLink} href="/custom-orders" className={TAB}>
                <TabPhoto photo={tenFrames} />
                Made for you
              </ButtonBase>
            </li>
          </ul>
        </div>
      </section>

      <section className="wrap flex-1 pb-9 lg:pb-12">
        <div className="flex items-center gap-2.5 py-3 lg:gap-5 lg:py-4">
          <p role="status" className="mr-auto whitespace-nowrap font-semibold">
            {shown.length} {shown.length === 1 ? 'piece' : 'pieces'}
          </p>

          <div className="hidden items-center gap-5 lg:flex">
            {stockCheck}
            <Dropdown label="Price" count={prices.length}>{priceChecks}</Dropdown>
            {allSizes.length > 1 && <Dropdown label="Size" count={sizes.length}>{sizeChecks}</Dropdown>}
          </div>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setAreFiltersOpen(true)}
            startIcon={<TuneIcon />}
            className="shrink-0 lg:hidden"
          >
            Filters{filterCount > 0 && ` (${filterCount})`}
          </Button>
          <Select
            size="small"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            inputProps={{ 'aria-label': 'Sort products' }}
            sx={{ minWidth: 0, width: { md: 200 }, height: 44, borderRadius: 999, fontWeight: 600 }}
          >
            {Object.keys(SORTS).map((name) => (
              <MenuItem key={name} value={name}>
                {name}
              </MenuItem>
            ))}
          </Select>
        </div>

        {(search || filterCount > 0) && (
          <ul className="mb-4 flex flex-wrap items-center gap-2">
            {search && <FilterChip label={`“${search}”`} onRemove={() => setUrlFilter('search', '')} />}
            {prices.map((name) => (
              <FilterChip key={name} label={name} onRemove={() => setPrices(prices.filter((other) => other !== name))} />
            ))}
            {sizes.map((name) => (
              <FilterChip key={name} label={name} onRemove={() => setSizes(sizes.filter((other) => other !== name))} />
            ))}
            {inStockOnly && <FilterChip label="In stock only" onRemove={() => setInStockOnly(false)} />}
            <li>
              <Button variant="text" onClick={clearFilters}>
                Clear all
              </Button>
            </li>
          </ul>
        )}

        {artworks === null ? (
          <Empty title="We could not load the shop" text="Please try again in a minute." muggu={8}>
            <Button href="/shop" variant="contained">Try again</Button>
          </Empty>
        ) : isEmptyCategory ? (
          <Empty title="New pieces are on the way" text="Don’t want to wait? We can make one just for you." muggu={2}>
            <Button component={NextLink} href={`/custom-orders?kind=${encodeURIComponent(category)}`} variant="contained">
              Ask for a custom order
            </Button>
          </Empty>
        ) : shown.length === 0 ? (
          <Empty title="Nothing matches your filters" text="Remove a filter, or search for something else." muggu={2}>
            <Button variant="contained" onClick={clearFilters}>Show everything</Button>
          </Empty>
        ) : (
          // The key brings the pieces in again when another category is chosen.
          // On a tablet, there are three or four in a row, so that no piece is alone in the last one.
          <ul
            key={category}
            className={`grid grid-cols-2 gap-x-3 gap-y-6 md:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-9 ${shown.length % 3 === 1 ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}
          >
            {shown.map((artwork, i) => (
              <li key={artwork.id} className="come-in min-w-0" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                <ArtCard artwork={artwork} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rise bg-leaf text-rice [--focus:var(--turmeric)]">
        <div className="wrap flex items-center gap-4 py-5 lg:gap-8">
          <Image src={tenFrames} alt="" sizes="6rem" className="h-28 w-20 shrink-0 rounded-full object-cover lg:h-32 lg:w-24" />
          <div className="flex flex-1 flex-wrap items-center justify-between gap-x-8 gap-y-3">
            <div>
              <Typography variant="h3" component="h2">Looking for something else?</Typography>
              <p>Tell us your idea, and we will paint it for you.</p>
            </div>
            <Button component={NextLink} href="/custom-orders" variant="contained" color="secondary">
              Start a custom order
            </Button>
          </div>
        </div>
      </section>

      <Sheet
        isOpen={areFiltersOpen}
        onClose={() => setAreFiltersOpen(false)}
        label="Filters"
        side="right"
        className="bg-paper text-ink"
      >
        <div className="flex h-(--bar) shrink-0 items-center justify-between bg-floor pl-4 pr-2 text-rice [--focus:var(--turmeric)]">
          <Typography variant="h3" component="h2">Filters</Typography>
          <IconButton color="inherit" onClick={() => setAreFiltersOpen(false)} aria-label="Close filters">
            <CloseIcon />
          </IconButton>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
          {priceChecks}
          {allSizes.length > 1 && sizeChecks}
          {stockCheck}
        </div>
        <div className="shrink-0 border-t border-edge bg-white p-4">
          <Button variant="contained" fullWidth onClick={() => setAreFiltersOpen(false)}>
            Show {shown.length} {shown.length === 1 ? 'piece' : 'pieces'}
          </Button>
        </div>
      </Sheet>
    </>
  );
}

const TAB =
  'group flex w-[4.9rem] flex-col items-center gap-1.5 rounded-2xl pt-1 text-center font-sans text-sm font-semibold leading-tight md:w-[6.6rem]';

/** A photo in the shape of our trays. Without a photo, a small muggu. */
function TabPhoto({ photo, isChosen = false }: { photo?: StaticImageData; isChosen?: boolean }) {
  return (
    <span
      className={`flex h-[5.5rem] w-15 items-center justify-center overflow-hidden rounded-full bg-rice text-kumkum outline-offset-2 transition-transform group-hover:-translate-y-1 md:h-28 md:w-19 ${isChosen ? 'outline-3 outline-current' : ''}`}
      style={isChosen ? { outlineColor: 'var(--focus)' } : undefined}
    >
      {photo ? (
        <Image src={photo} alt="" sizes="76px" className="h-full w-full object-cover" />
      ) : (
        <Muggu drawing={5} className="w-[86%]" />
      )}
    </span>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <li>
      {/* A tap anywhere on it removes it, not only on the cross. */}
      <Chip
        color="secondary"
        label={label}
        onClick={onRemove}
        onDelete={onRemove}
        deleteIcon={<CloseIcon />}
        aria-label={`Remove ${label}`}
        sx={{ height: 40, borderRadius: 999, fontSize: '0.9375rem' }}
      />
    </li>
  );
}
