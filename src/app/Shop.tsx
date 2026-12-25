'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import ArtCard from '@/components/gallery/ArtCard';
import { Artwork } from '@/types';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { CATEGORIES, CATEGORY_TEXT } from '@/lib/shop';
import {
  Sparkles,
  SlidersHorizontal,
  X,
  ArrowUpDown,
  Search,
  Play,
  ArrowRight,
  Compass,
  Brush,
} from 'lucide-react';

type SortOption = 'recommended' | 'price_asc' | 'price_desc' | 'newest';

interface PriceBucket {
  id: string;
  label: string;
  min: number;
  max: number;
}

const PRICE_BUCKETS: PriceBucket[] = [
  { id: 'under-500', label: 'Under ₹500', min: 0, max: 499 },
  { id: '500-1000', label: '₹500 to ₹1,000', min: 500, max: 1000 },
  { id: '1000-1500', label: '₹1,000 to ₹1,500', min: 1001, max: 1500 },
  { id: 'above-1500', label: 'Above ₹1,500', min: 1501, max: Infinity },
];

export default function Shop() {
  const searchParams = useSearchParams();

  // The address holds the search and the categories, so the menu, the filters and the back
  // button always agree.
  const search = searchParams.get('search') || '';
  const urlCategory = searchParams.get('category') || '';
  const selectedCategories = useMemo(
    () => CATEGORIES.filter((name) => urlCategory.split(',').includes(name)),
    [urlCategory]
  );
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [selectedDimensions, setSelectedDimensions] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const setUrlFilter = (name: 'search' | 'category', value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(name, value);
    else params.delete(name);
    window.history.pushState(null, '', params.size > 0 ? `/?${params}` : '/');
  };
  const setSelectedCategories = (names: string[]) => setUrlFilter('category', names.join(','));

  // Fetch all artworks and filter/sort smoothly on client for instant Myntra-like faceting
  const { data: artworks = [], isLoading, error } = useQuery<Artwork[]>({
    queryKey: ['artworks'],
    queryFn: async () => {
      const res = await fetch('/api/artworks');
      if (!res.ok) throw new Error('Failed to fetch artworks');
      return res.json();
    },
  });

  // Extract unique dimensions & category counts from all artworks
  const dimensionOptions = useMemo(() => {
    const dims = Array.from(new Set(artworks.map((a) => a.dimensions).filter(Boolean)));
    return dims.sort();
  }, [artworks]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of CATEGORIES) counts[cat] = 0;
    for (const art of artworks) {
      const match = CATEGORIES.find(
        (c) => c.toLowerCase() === art.category.toLowerCase()
      );
      if (match) counts[match] = (counts[match] || 0) + 1;
    }
    return counts;
  }, [artworks]);

  // Apply filters + sorting
  const filteredArtworks = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = artworks.filter((art) => {
      if (q) {
        const matchesQuery =
          art.title.toLowerCase().includes(q) ||
          art.description.toLowerCase().includes(q) ||
          art.category.toLowerCase().includes(q) ||
          art.material.toLowerCase().includes(q) ||
          art.dimensions.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (selectedCategories.length > 0) {
        const matchesCat = selectedCategories.some(
          (c) => c.toLowerCase() === art.category.toLowerCase()
        );
        if (!matchesCat) return false;
      }

      if (selectedPrices.length > 0) {
        const matchesPrice = selectedPrices.some((bucketId) => {
          const bucket = PRICE_BUCKETS.find((b) => b.id === bucketId);
          if (!bucket) return false;
          return art.price >= bucket.min && art.price <= bucket.max;
        });
        if (!matchesPrice) return false;
      }

      if (selectedDimensions.length > 0) {
        if (!selectedDimensions.includes(art.dimensions)) return false;
      }

      if (inStockOnly && art.stock <= 0) {
        return false;
      }

      return true;
    });

    const sorted = [...filtered];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'newest') {
      sorted.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return sorted;
  }, [
    artworks,
    search,
    selectedCategories,
    selectedPrices,
    selectedDimensions,
    inStockOnly,
    sortBy,
  ]);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(
      list.includes(value) ? list.filter((i) => i !== value) : [...list, value]
    );
  };

  const activeFilterCount =
    selectedCategories.length +
    selectedPrices.length +
    selectedDimensions.length +
    (inStockOnly ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedPrices([]);
    setSelectedDimensions([]);
    setInStockOnly(false);
    window.history.pushState(null, '', '/');
  };

  const onlyCategory = selectedCategories.length === 1 ? selectedCategories[0] : null;
  const isEmptyCategory = onlyCategory !== null && categoryCounts[onlyCategory] === 0;
  const heading = onlyCategory ?? 'All Products';

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#EAE3DB] pb-3">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-dark">
          Filters
        </span>
        {activeFilterCount > 0 && (
          <button
            onClick={clearAllFilters}
            className="text-[11px] font-bold uppercase tracking-wider text-brand-accent hover:underline cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Categories */}
      <div className="border-b border-[#EAE3DB] pb-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-dark mb-3">
          Categories
        </h3>
        <div className="space-y-2.5">
          {CATEGORIES.map((cat) => (
            <label
              key={cat}
              className="flex items-center justify-between text-xs text-brand-dark/80 cursor-pointer hover:text-brand-dark"
            >
              <span className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(cat)}
                  onChange={() =>
                    toggleItem(selectedCategories, cat, setSelectedCategories)
                  }
                  className="w-4 h-4 rounded border-[#EAE3DB] accent-brand-accent cursor-pointer"
                />
                <span>{cat}</span>
              </span>
              <span className="text-[11px] text-brand-dark/45">
                ({categoryCounts[cat] ?? 0})
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Price */}
      <div className="border-b border-[#EAE3DB] pb-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-dark mb-3">
          Price
        </h3>
        <div className="space-y-2.5">
          {PRICE_BUCKETS.map((bucket) => (
            <label
              key={bucket.id}
              className="flex items-center gap-2.5 text-xs text-brand-dark/80 cursor-pointer hover:text-brand-dark"
            >
              <input
                type="checkbox"
                checked={selectedPrices.includes(bucket.id)}
                onChange={() =>
                  toggleItem(selectedPrices, bucket.id, setSelectedPrices)
                }
                className="w-4 h-4 rounded border-[#EAE3DB] accent-brand-accent cursor-pointer"
              />
              <span>{bucket.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Dimensions */}
      {dimensionOptions.length > 0 && (
        <div className="border-b border-[#EAE3DB] pb-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-dark mb-3">
            Size
          </h3>
          <div className="space-y-2.5">
            {dimensionOptions.map((dim) => (
              <label
                key={dim}
                className="flex items-center gap-2.5 text-xs text-brand-dark/80 cursor-pointer hover:text-brand-dark"
              >
                <input
                  type="checkbox"
                  checked={selectedDimensions.includes(dim)}
                  onChange={() =>
                    toggleItem(selectedDimensions, dim, setSelectedDimensions)
                  }
                  className="w-4 h-4 rounded border-[#EAE3DB] accent-brand-accent cursor-pointer"
                />
                <span>{dim}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Availability */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-dark mb-3">
          Availability
        </h3>
        <label className="flex items-center gap-2.5 text-xs text-brand-dark/80 cursor-pointer hover:text-brand-dark">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 rounded border-[#EAE3DB] accent-brand-accent cursor-pointer"
          />
          <span>Exclude Out of Stock</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen">
      {/* Compact Storefront Banner with Smooth Entrance */}
      <section className="bg-brand-light border-b border-[#EAE3DB] py-6 md:py-10 px-4 md:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-2"
          >
            <div className="inline-flex items-center space-x-1.5 bg-[#EAE3DB]/80 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider text-brand-dark/80">
              <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
              <span>Handmade Art from Our Studio</span>
            </div>
            <h1 className="font-serif text-2xl md:text-4xl tracking-tight text-brand-dark">
              Mindful Art for <span className="italic text-brand-accent">Soulful Spaces</span>
            </h1>
          </motion.div>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="text-xs md:text-sm text-brand-dark/70 max-w-md leading-relaxed"
          >
            Hand-painted trays, little Ganeshas, frames and paintings for your home. You can also{' '}
            <Link href="/custom-orders" className="font-semibold text-brand-accent hover:underline">
              ask for a piece made just for you
            </Link>
            .
          </motion.p>
        </div>

        {/* Mobile Quick-Category Pill Strip */}
        <div className="max-w-7xl mx-auto mt-4 flex lg:hidden items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setSelectedCategories([])}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
              selectedCategories.length === 0
                ? 'bg-brand-dark text-white border-brand-dark'
                : 'bg-brand-card text-brand-dark/75 border-[#EAE3DB]'
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => {
            const active = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                onClick={() =>
                  setSelectedCategories(active ? [] : [cat])
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-brand-accent text-white border-brand-accent'
                    : 'bg-brand-card text-brand-dark/75 border-[#EAE3DB]'
                }`}
              >
                {cat}
              </button>
            );
          })}
          <Link
            href="/custom-orders"
            className="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border border-brand-accent text-brand-accent"
          >
            Custom Orders
          </Link>
        </div>
      </section>

      {/* Main Myntra-style Catalog Layout */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8 flex-grow w-full">
        {/* Breadcrumb + Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#EAE3DB] mb-6">
          <div>
            <div className="text-xs text-brand-dark/55 mb-1">
              Home / <span className="text-brand-dark font-semibold">{heading}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <h2 className="font-serif text-lg md:text-xl font-semibold text-brand-dark">
                {heading}
              </h2>
              <span className="text-xs text-brand-dark/60">
                — {filteredArtworks.length} {filteredArtworks.length === 1 ? 'item' : 'items'}
              </span>
            </div>
            {onlyCategory && (
              <p className="text-xs text-brand-dark/60 mt-1">{CATEGORY_TEXT[onlyCategory]}</p>
            )}
          </div>

          {/* Mobile Filter Trigger + Sort By Dropdown */}
          <div className="flex items-center justify-between sm:justify-end gap-3">
            <button
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#EAE3DB] bg-brand-card text-xs font-bold uppercase tracking-wider text-brand-dark"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-brand-accent" />
              <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
            </button>

            <div className="flex items-center gap-2 border border-[#EAE3DB] bg-brand-card rounded-md px-3 py-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-brand-dark/50" />
              <span className="text-xs text-brand-dark/60 hidden sm:inline">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="text-xs font-bold text-brand-dark bg-transparent focus:outline-hidden cursor-pointer"
                aria-label="Sort products"
              >
                <option value="recommended">Recommended</option>
                <option value="newest">What&apos;s New</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {search.trim() && (
              <span className="inline-flex items-center gap-1.5 bg-brand-light border border-[#EAE3DB] text-xs font-medium text-brand-dark px-3 py-1 rounded-full">
                <Search className="w-3 h-3 text-brand-accent" />
                &ldquo;{search}&rdquo;
                <button
                  onClick={() => setUrlFilter('search', '')}
                  className="hover:text-red-600 cursor-pointer"
                  aria-label="Remove search filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
            {selectedCategories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 bg-brand-light border border-[#EAE3DB] text-xs font-medium text-brand-dark px-3 py-1 rounded-full"
              >
                {cat}
                <button
                  onClick={() =>
                    toggleItem(selectedCategories, cat, setSelectedCategories)
                  }
                  className="hover:text-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
            {selectedPrices.map((id) => {
              const bucket = PRICE_BUCKETS.find((b) => b.id === id);
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1.5 bg-brand-light border border-[#EAE3DB] text-xs font-medium text-brand-dark px-3 py-1 rounded-full"
                >
                  {bucket?.label}
                  <button
                    onClick={() => toggleItem(selectedPrices, id, setSelectedPrices)}
                    className="hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              );
            })}
            {selectedDimensions.map((dim) => (
              <span
                key={dim}
                className="inline-flex items-center gap-1.5 bg-brand-light border border-[#EAE3DB] text-xs font-medium text-brand-dark px-3 py-1 rounded-full"
              >
                {dim}
                <button
                  onClick={() =>
                    toggleItem(selectedDimensions, dim, setSelectedDimensions)
                  }
                  className="hover:text-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
            {inStockOnly && (
              <span className="inline-flex items-center gap-1.5 bg-brand-light border border-[#EAE3DB] text-xs font-medium text-brand-dark px-3 py-1 rounded-full">
                In Stock Only
                <button
                  onClick={() => setInStockOnly(false)}
                  className="hover:text-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>
        )}

        {/* Sidebar + Grid */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden lg:block w-60 shrink-0 sticky top-32 bg-brand-card border border-[#EAE3DB] rounded-xl p-5 shadow-2xs">
            {FilterPanel}
          </aside>

          {/* Product Grid Area */}
          <div className="flex-grow w-full">
            {isLoading && (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="animate-pulse flex flex-col space-y-3">
                    <div className="aspect-[4/5] w-full bg-[#EAE3DB]/50 rounded-xl" />
                    <div className="h-3.5 bg-[#EAE3DB]/50 rounded w-3/4" />
                    <div className="h-3.5 bg-[#EAE3DB]/50 rounded w-1/2" />
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="text-center py-12 text-red-600 font-medium">
                Failed to load gallery. Please check your database connection or try again.
              </div>
            )}

            {!isLoading && !error && (
              <>
                {filteredArtworks.length === 0 && isEmptyCategory ? (
                  <div className="text-center py-20 bg-brand-card border border-[#EAE3DB] rounded-xl px-6">
                    <p className="font-serif text-xl text-brand-dark mb-2">New pieces are on the way</p>
                    <p className="text-xs text-brand-dark/60 mb-6">
                      Don&apos;t want to wait? We can make one just for you.
                    </p>
                    <Link
                      href={`/custom-orders?kind=${encodeURIComponent(onlyCategory!)}`}
                      className="inline-block bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-widest px-6 py-3 rounded-full transition-colors"
                    >
                      Ask for a Custom Order
                    </Link>
                  </div>
                ) : filteredArtworks.length === 0 ? (
                  <div className="text-center py-20 bg-brand-card border border-[#EAE3DB] rounded-xl px-6">
                    <p className="font-serif text-xl text-brand-dark mb-2">
                      Nothing matches your filters
                    </p>
                    <p className="text-xs text-brand-dark/60 mb-6">
                      Try removing a filter or searching for something else.
                    </p>
                    <button
                      onClick={clearAllFilters}
                      className="bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-widest px-6 py-3 rounded-full transition-colors cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 md:gap-6">
                    {filteredArtworks.map((artwork, idx) => (
                      <motion.div
                        key={artwork.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.3) }}
                      >
                        <ArtCard artwork={artwork} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Explore Studio Blog & About Raaga Artspace Strip */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pb-14 w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
          >
            <Link
              href="/custom-orders"
              className="group h-full flex items-center justify-between gap-4 bg-brand-card border border-[#EAE3DB] hover:border-brand-accent rounded-2xl p-6 shadow-2xs hover:shadow-md transition-all"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-accent">
                  <Brush className="w-3.5 h-3.5" />
                  <span>Custom Orders</span>
                </span>
                <h3 className="font-serif text-xl text-brand-dark group-hover:text-brand-accent transition-colors">
                  Made Just for You
                </h3>
                <p className="text-xs text-brand-dark/65">
                  Send us your idea and a photo, for one piece or many gifts.
                </p>
              </div>
              <span className="w-10 h-10 rounded-full bg-brand-light group-hover:bg-brand-accent group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
          >
            <Link
              href="/blog"
              className="group h-full flex items-center justify-between gap-4 bg-brand-card border border-[#EAE3DB] hover:border-brand-accent rounded-2xl p-6 shadow-2xs hover:shadow-md transition-all"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-accent">
                  <Play className="w-3.5 h-3.5" />
                  <span>Studio Reels &amp; Blog</span>
                </span>
                <h3 className="font-serif text-xl text-brand-dark group-hover:text-brand-accent transition-colors">
                  Watch the Brushstrokes Behind Every Canvas
                </h3>
                <p className="text-xs text-brand-dark/65">
                  Explore meditative mandala drawing clips, classical dance sketches, and studio stories.
                </p>
              </div>
              <span className="w-10 h-10 rounded-full bg-brand-light group-hover:bg-brand-accent group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, delay: 0.08 }}
          >
            <Link
              href="/about"
              className="group h-full flex items-center justify-between gap-4 bg-brand-light border border-[#EAE3DB] hover:border-brand-accent rounded-2xl p-6 shadow-2xs hover:shadow-md transition-all"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-accent">
                  <Compass className="w-3.5 h-3.5" />
                  <span>About Raaga Artspace</span>
                </span>
                <h3 className="font-serif text-xl text-brand-dark group-hover:text-brand-accent transition-colors">
                  Our Philosophy &amp; Mindful Craftsmanship
                </h3>
                <p className="text-xs text-brand-dark/65">
                  Learn how we blend sacred geometry, archival materials, and visual meditation for your home.
                </p>
              </div>
              <span className="w-10 h-10 rounded-full bg-white group-hover:bg-brand-accent group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative bg-brand-card w-80 max-w-[85vw] h-full p-6 overflow-y-auto shadow-2xl z-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-serif text-lg text-brand-dark">Filters</span>
                <button
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="p-1 text-brand-dark/70 hover:text-brand-dark"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {FilterPanel}
            </div>
            <button
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full bg-brand-accent text-white text-xs font-bold uppercase tracking-widest py-3.5 rounded-md"
            >
              Apply ({filteredArtworks.length} items)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
