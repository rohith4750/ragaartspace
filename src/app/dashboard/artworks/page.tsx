'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Add from '@mui/icons-material/Add';
import Close from '@mui/icons-material/Close';
import Delete from '@mui/icons-material/Delete';
import Edit from '@mui/icons-material/Edit';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormHelperText from '@mui/material/FormHelperText';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useNotify } from '@/components/providers/NotifyProvider';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import PhotoPicker from '@/components/ui/PhotoPicker';
import { sendForm } from '@/lib/send-json';
import { formatRupees } from '@/lib/money';
import { CATEGORIES, MAX_CHOICES, MAX_PRODUCT_PHOTOS } from '@/lib/shop';
import { shrinkPhoto } from '@/lib/shrink-photo';
import { Artwork } from '@/types';

type Errors = Partial<Record<'title' | 'category' | 'price' | 'stock' | 'dimensions' | 'choices' | 'photos', string>>;

export default function AdminArtworksPage() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const isPhone = useMediaQuery(useTheme().breakpoints.down('md'));

  // Modal control states
  // The search at the top of the dashboard links to one product.
  const search = useSearchParams().get('search') ?? '';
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
  const [errors, setErrors] = useState<Errors>({});
  const [deleting, setDeleting] = useState<Artwork | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Fetch artworks
  const { data: artworks = [], isLoading, error } = useQuery<Artwork[]>({
    queryKey: ['admin-artworks'],
    queryFn: async () => {
      const res = await fetch('/api/artworks');
      if (!res.ok) throw new Error('Failed to fetch artworks');
      return res.json();
    },
  });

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
    } catch (err) {
      setUploadError((err as Error).message || 'Failed to upload the photo. Make sure you are signed in.');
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
      notify(editingArtwork ? 'Product saved' : 'Product published');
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
      notify('Product deleted');
    },
    onError: (err) => notify(err.message || 'Failed to delete the product', 'error'),
    onSettled: () => setIsDeleteOpen(false),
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
    setErrors({});
    saveMutation.reset();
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
    setErrors({});
    saveMutation.reset();
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found: Errors = {};
    if (!title.trim()) found.title = 'Please enter a name.';
    if (!category) found.category = 'Please choose a category.';
    if (!(parseFloat(price) >= 0)) found.price = 'Please enter a price of 0 or more.';
    if (!/^\d+$/.test(stock.trim())) found.stock = 'Please enter a whole number of 0 or more.';
    if (!dimensions.trim()) found.dimensions = 'Please enter the size.';
    if (choices.split(',').filter((choice) => choice.trim()).length > MAX_CHOICES) {
      found.choices = `Please use at most ${MAX_CHOICES} options.`;
    }
    if (photos.length === 0) found.photos = 'Please add at least one photo.';
    setErrors(found);
    if (Object.keys(found).length === 0) saveMutation.mutate();
  };

  const isBusy = isUploading || saveMutation.isPending;
  const close = () => !isBusy && setIsModalOpen(false);

  /** What every text field of the form has in common. */
  const field = (name: keyof Errors, hint?: string) => ({
    error: !!errors[name],
    helperText: errors[name] ?? hint,
  });

  const columns: GridColDef<Artwork>[] = [
    {
      field: 'imageUrl',
      headerName: 'Photo',
      width: 76,
      sortable: false,
      filterable: false,
      disableExport: true,
      renderCell: ({ row }) => (
        <Avatar variant="rounded" src={row.imageUrl} alt="" sx={{ width: 40, height: 40 }} />
      ),
    },
    {
      field: 'title',
      headerName: 'Name',
      flex: 1,
      minWidth: 150,
      renderCell: ({ row }) => (
        <Box>
          <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{row.title}</Typography>
          {isPhone && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {formatRupees(row.price)}, {row.stock} in stock
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: 'category',
      headerName: 'Category',
      width: 150,
      renderCell: ({ value }) => <Chip size="small" variant="outlined" label={value} />,
    },
    {
      field: 'price',
      headerName: 'Price',
      type: 'number',
      width: 110,
      renderCell: ({ row }) => formatRupees(row.price),
    },
    {
      field: 'stock',
      headerName: 'Stock',
      type: 'number',
      width: 90,
      renderCell: ({ row }) => (
        <Chip
          size="small"
          label={row.stock}
          color={row.stock <= 0 ? 'error' : row.stock <= 3 ? 'warning' : 'success'}
        />
      ),
    },
    { field: 'dimensions', headerName: 'Size', width: 150 },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 112,
      align: 'right',
      headerAlign: 'right',
      sortable: false,
      filterable: false,
      disableExport: true,
      renderCell: ({ row }) => (
        <>
          <Tooltip title="Edit">
            <IconButton onClick={() => handleOpenEdit(row)} aria-label={`Edit ${row.title}`}>
              <Edit />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton
              color="error"
              onClick={() => {
                setDeleting(row);
                setIsDeleteOpen(true);
              }}
              aria-label={`Delete ${row.title}`}
            >
              <Delete />
            </IconButton>
          </Tooltip>
        </>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader title="Products" text="Add what you sell, and keep prices, stock and photos up to date.">
        <Button variant="contained" startIcon={<Add />} onClick={handleOpenAdd}>
          Add product
        </Button>
      </AdminPageHeader>

      {error ? (
        <Alert severity="error">Failed to load products. Please refresh the page.</Alert>
      ) : (
        <DataGrid
          // Starts again with the columns that fit when the screen changes.
          key={`${isPhone} ${search}`}
          rows={artworks}
          columns={columns}
          loading={isLoading}
          showToolbar
          disableRowSelectionOnClick
          getRowHeight={() => 'auto'}
          pageSizeOptions={[10, 25, 50, 100]}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
            columns: {
              columnVisibilityModel: isPhone
                ? { imageUrl: false, category: false, price: false, stock: false, dimensions: false }
                : {},
            },
            // The search also looks in columns that a phone has no space for.
            filter: { filterModel: {
                items: [],
                quickFilterValues: search.split(' ').filter(Boolean),
                quickFilterExcludeHiddenColumns: false,
              },
            },
          }}
          slotProps={{ toolbar: { csvOptions: { fileName: 'products', allColumns: true } } }}
          localeText={{ noRowsLabel: 'No products yet. Use "Add product" to add one.' }}
          sx={{ '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', py: 0.75 }, minHeight: 240 }}
        />
      )}

      <Dialog
        open={isModalOpen}
        // A tap next to the form should not throw away what someone typed.
        onClose={(_, reason) => reason !== 'backdropClick' && close()}
        fullScreen={isPhone}
        fullWidth
        maxWidth="md"
        aria-labelledby="product-title"
        slotProps={{ paper: { component: 'form', onSubmit: handleSubmit, noValidate: true } as object }}
      >
        <DialogTitle id="product-title" sx={{ pr: 8 }}>
          {editingArtwork ? `Edit ${editingArtwork.title}` : 'Add product'}
        </DialogTitle>
        <IconButton onClick={close} disabled={isBusy} aria-label="Close" sx={{ position: 'absolute', top: 10, right: 12 }}>
          <Close />
        </IconButton>
        <DialogContent dividers>
          {(uploadError || saveMutation.error) && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {uploadError || saveMutation.error?.message}
            </Alert>
          )}

          <Typography sx={{ fontWeight: 600, mb: 1.5 }}>Photos (up to {MAX_PRODUCT_PHOTOS})</Typography>
          <PhotoPicker
            photos={photos}
            limit={MAX_PRODUCT_PHOTOS}
            isAdding={isUploading}
            onAdd={handleAddPhotos}
            onRemove={(photo) => setPhotos(photos.filter((other) => other !== photo))}
            onMakeMain={(photo) => setPhotos([photo, ...photos.filter((other) => other !== photo)])}
          />
          {errors.photos && photos.length === 0 && <FormHelperText error>{errors.photos}</FormHelperText>}

          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Name"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Chitra Charm Tray"
                {...field('title')}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                label="Category"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                {...field('category')}
              >
                {CATEGORIES.map((name) => (
                  <MenuItem key={name} value={name}>
                    {name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Price"
                type="number"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                slotProps={{
                  htmlInput: { min: 0, step: '0.01' },
                  input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
                }}
                {...field('price')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="In stock"
                type="number"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                slotProps={{ htmlInput: { min: 0 } }}
                {...field('stock')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Size"
                required
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="e.g. 12 x 8 inches"
                {...field('dimensions')}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Material (optional)"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g. Wood"
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Options (optional)"
                value={choices}
                onChange={(e) => setChoices(e.target.value)}
                placeholder="e.g. Red, Blue, Green"
                {...field(
                  'choices',
                  `The customer picks one. Up to ${MAX_CHOICES}, with commas between them, all at the same price. For another price, add another product.`
                )}
              />
            </Grid>
            <Grid size={12}>
              <TextField
                label="Description"
                multiline
                minRows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What it is, how it is made and how to look after it"
              />
            </Grid>
            <Grid size={12}>
              <TextField
                label="In the box (optional, one thing per line)"
                multiline
                minRows={3}
                value={boxContents}
                onChange={(e) => setBoxContents(e.target.value)}
                placeholder={'1 Ganesha idol\n1 paint set\n1 brush'}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button color="inherit" onClick={close} disabled={isBusy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isUploading} loading={saveMutation.isPending}>
            {editingArtwork ? 'Save changes' : 'Publish product'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        title="Delete this product?"
        text={`"${deleting?.title}" will be deleted for good.`}
        action="Delete"
        isBusy={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        onClose={() => setIsDeleteOpen(false)}
      />
    </>
  );
}
