'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Loader2, X, Palette, AlertCircle } from 'lucide-react';
import PhotoPicker from '@/components/ui/PhotoPicker';
import { sendForm } from '@/lib/send-json';
import { CATEGORIES, MAX_CHOICES, MAX_PRODUCT_PHOTOS } from '@/lib/shop';
import { shrinkPhoto } from '@/lib/shrink-photo';
import { Artwork } from '@/types';

export default function AdminArtworksPage() {
  const queryClient = useQueryClient();

  // Modal control states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState<Artwork | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [material, setMaterial] = useState('');
  const [choices, setChoices] = useState('');
  const [boxContents, setBoxContents] = useState('');
  // The first photo is the main one.
  const [photos, setPhotos] = useState<string[]>([]);

  // Local helper states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Fetch artworks
  const { data: artworks = [], isLoading, error } = useQuery<Artwork[]>({
    queryKey: ['admin-artworks'],
    queryFn: async () => {
      const res = await fetch('/api/artworks');
      if (!res.ok) throw new Error('Failed to fetch artworks');
      return res.json();
    },
  });

  // Open modal for adding
  const handleOpenAdd = () => {
    setEditingArtwork(null);
    setTitle('');
    setDescription('');
    setCategory('');
    setPrice('');
    setStock('');
    setDimensions('');
    setMaterial('');
    setChoices('');
    setBoxContents('');
    setPhotos([]);
    setUploadError('');
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEdit = (artwork: Artwork) => {
    setEditingArtwork(artwork);
    setTitle(artwork.title);
    setDescription(artwork.description);
    // Asks for a new category if the shop no longer has the old one.
    setCategory(CATEGORIES.find((name) => name === artwork.category) ?? '');
    setPrice(artwork.price.toString());
    setStock(artwork.stock.toString());
    setDimensions(artwork.dimensions);
    setMaterial(artwork.material);
    setChoices(artwork.choices.join(', '));
    setBoxContents(artwork.boxContents);
    setPhotos([artwork.imageUrl, ...artwork.images]);
    setUploadError('');
    setIsModalOpen(true);
  };

  // Uploads one photo after another, so they stay in the order they were picked
  const handleAddPhotos = async (files: File[]) => {
    setIsUploading(true);
    setUploadError('');
    try {
      for (const file of files) {
        const form = new FormData();
        form.append('file', await shrinkPhoto(file, 2000));
        const { imageUrl } = await sendForm('/api/upload', form);
        setPhotos((current) => [...current, imageUrl]);
      }
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload the photo. Make sure you are signed in.');
    } finally {
      setIsUploading(false);
    }
  };

  // Mutation for creating/updating
  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title,
        description,
        category,
        price: parseFloat(price),
        dimensions,
        material,
        choices: choices.split(','),
        boxContents,
        imageUrl: photos[0],
        images: photos.slice(1),
        // Someone may be buying it right now, so only send the stock if it was edited.
        ...(stock !== editingArtwork?.stock.toString() && { stock: parseInt(stock) }),
      };

      const url = editingArtwork ? `/api/artworks/${editingArtwork.id}` : '/api/artworks';
      const method = editingArtwork ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to save the product');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-artworks'] });
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      alert(err.message || 'Operation failed');
    },
  });

  // Mutation for deleting
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/artworks/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to delete the product');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-artworks'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to delete the product');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (photos.length === 0) {
      setUploadError('Please add at least one photo.');
      return;
    }
    saveMutation.mutate();
  };

  const handleDelete = (id: string, title: string) => {
    if (confirm(`Are you sure you want to permanently delete "${title}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-brand-dark mb-2">Products</h1>
          <p className="text-sm text-brand-dark/60">
            Add what you sell, and keep prices, stock and photos up to date.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold tracking-widest uppercase px-6 py-3.5 rounded-full transition-all duration-300 shadow-xs flex items-center justify-center space-x-2 cursor-pointer self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Catalog Table Card */}
      <div className="bg-brand-card rounded-2xl border border-[#EAE3DB] shadow-xs p-6 overflow-hidden">
        {isLoading ? (
          <div className="space-y-4 py-8 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-[#EAE3DB]/30 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-600 font-medium">
            Failed to load products. Please refresh the page.
          </div>
        ) : artworks.length === 0 ? (
          <div className="text-center py-12 text-brand-dark/50 font-serif">
            No products yet. Click &quot;Add Product&quot; to add one!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-brand-dark/40 border-b border-[#F8F4EF]">
                  <th className="pb-3 font-semibold">Image</th>
                  <th className="pb-3 font-semibold">Title</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold text-right">Price</th>
                  <th className="pb-3 font-semibold text-center">Stock</th>
                  <th className="pb-3 font-semibold">Size</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F4EF] text-brand-dark/80">
                {artworks.map((artwork) => (
                  <tr key={artwork.id} className="hover:bg-brand-light/35 transition-colors">
                    <td className="py-4">
                      <span className="w-12 h-12 rounded-lg bg-brand-light overflow-hidden flex border border-[#EAE3DB]">
                        <img
                          src={artwork.imageUrl}
                          alt={artwork.title}
                          className="w-full h-full object-cover"
                        />
                      </span>
                    </td>
                    <td className="py-4 font-serif text-base text-brand-dark font-medium">
                      {artwork.title}
                    </td>
                    <td className="py-4">
                      <span className="bg-[#EAE3DB]/75 text-brand-dark text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full">
                        {artwork.category}
                      </span>
                    </td>
                    <td className="py-4 text-right font-serif">
                      ₹{artwork.price.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        artwork.stock <= 0
                          ? 'bg-red-100 text-red-800'
                          : artwork.stock <= 3
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {artwork.stock}
                      </span>
                    </td>
                    <td className="py-4 text-xs text-brand-dark/60">{artwork.dimensions}</td>
                    <td className="py-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(artwork)}
                        className="text-brand-dark/60 hover:text-brand-accent p-1.5 hover:bg-brand-light rounded-lg transition-colors cursor-pointer"
                        title="Edit product"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(artwork.id, artwork.title)}
                        className="text-brand-dark/40 hover:text-red-600 p-1.5 hover:bg-brand-light rounded-lg transition-colors cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/45 backdrop-blur-xs px-4">
          <div className="bg-brand-card rounded-3xl max-w-2xl w-full border border-[#EAE3DB] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#EAE3DB] flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Palette className="w-5 h-5 text-brand-accent" />
                <h2 className="font-serif text-xl text-brand-dark">
                  {editingArtwork ? `Edit ${editingArtwork.title}` : 'Add Product'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                disabled={isUploading}
                aria-label="Close"
                className="p-1 hover:bg-brand-light rounded-full text-brand-dark/60 hover:text-brand-dark transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6 space-y-6">
              {uploadError && (
                <div className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-100 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block">
                  Photos (up to {MAX_PRODUCT_PHOTOS})
                </span>
                <PhotoPicker
                  photos={photos}
                  limit={MAX_PRODUCT_PHOTOS}
                  isAdding={isUploading}
                  onAdd={handleAddPhotos}
                  onRemove={(photo) => setPhotos(photos.filter((other) => other !== photo))}
                  onMakeMain={(photo) => setPhotos([photo, ...photos.filter((other) => other !== photo)])}
                />
              </div>

              {/* Form Input fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark"
                    placeholder="e.g. Chitra Charm Tray"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block">
                    Category
                  </label>
                  <select
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark"
                  >
                    <option value="" disabled>
                      Please choose
                    </option>
                    {CATEGORIES.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark"
                    placeholder="e.g. 799"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark"
                    placeholder="e.g. 10"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block">
                    Size
                  </label>
                  <input
                    type="text"
                    required
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                    className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark"
                    placeholder="e.g. 12 x 8 inches"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label
                    htmlFor="material"
                    className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block"
                  >
                    Material (optional)
                  </label>
                  <input
                    id="material"
                    type="text"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark"
                    placeholder="e.g. Wood"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="choices"
                    className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block"
                  >
                    Options (optional)
                  </label>
                  <input
                    id="choices"
                    type="text"
                    value={choices}
                    onChange={(e) => setChoices(e.target.value)}
                    className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark"
                    placeholder="e.g. Red, Blue, Green"
                  />
                  <p className="text-[11px] text-brand-dark/60">
                    The customer picks one. Up to {MAX_CHOICES}, with commas between them, all at the same
                    price. For another price, add another product.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark resize-none"
                  placeholder="What it is, how it is made and how to look after it"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="boxContents"
                  className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block"
                >
                  In the box (optional, one thing per line)
                </label>
                <textarea
                  id="boxContents"
                  rows={3}
                  value={boxContents}
                  onChange={(e) => setBoxContents(e.target.value)}
                  className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark resize-none"
                  placeholder={'1 Ganesha idol\n1 paint set\n1 brush'}
                />
              </div>

              {/* Submit panel */}
              <div className="border-t border-[#EAE3DB] pt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isUploading}
                  className="px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider border border-[#EAE3DB] text-brand-dark hover:bg-brand-light transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending || isUploading}
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold tracking-widest uppercase px-6 py-2.5 rounded-full shadow-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                >
                  {saveMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingArtwork ? 'Save Changes' : 'Publish Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
