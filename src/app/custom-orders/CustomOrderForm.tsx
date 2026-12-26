'use client';

import React, { useState } from 'react';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import MuiLink from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useFieldErrors } from '@/app/checkout/use-field-errors';
import Empty from '@/components/ui/Empty';
import NextLink from '@/components/ui/NextLink';
import Petals from '@/components/ui/Petals';
import PhotoPicker from '@/components/ui/PhotoPicker';
import { sendForm } from '@/lib/send-json';
import { CUSTOM_ORDER_KINDS, MAX_CUSTOM_ORDER_PHOTOS } from '@/lib/shop';
import { shrinkPhoto } from '@/lib/shrink-photo';

interface Props {
  firstKind: string;
  artwork: { id: string; title: string; imageUrl: string } | null;
  instagramUrl: string;
  whatsappUrl: string | null;
}

export default function CustomOrderForm({ firstKind, artwork, instagramUrl, whatsappUrl }: Props) {
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([]);
  const [step, setStep] = useState<'form' | 'adding' | 'sending'>('form');
  const [error, setError] = useState('');
  const { formProps, errorProps } = useFieldErrors();
  const [sent, setSent] = useState<{ number: string; phone: string } | null>(null);

  const addPhotos = async (files: File[]) => {
    setError('');
    setStep('adding');
    try {
      for (const original of files) {
        const file = await shrinkPhoto(original, 1400);
        setPhotos((current) => [...current, { file, preview: URL.createObjectURL(file) }]);
      }
    } catch (err) {
      setError((err as Error).message);
    }
    setStep('form');
  };

  const removePhoto = (preview: string) => {
    URL.revokeObjectURL(preview);
    setPhotos((current) => current.filter((photo) => photo.preview !== preview));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget as HTMLFormElement);
    for (const { file } of photos) form.append('photos', file);
    setError('');
    setStep('sending');
    try {
      const { number } = await sendForm('/api/custom-orders', form);
      setSent({ number, phone: String(form.get('phone')) });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
    setStep('form');
  };

  const startAgain = () => {
    photos.forEach(({ preview }) => URL.revokeObjectURL(preview));
    setPhotos([]);
    setSent(null);
  };

  const chat = (
    <p>
      Rather chat? Message us on{' '}
      {whatsappUrl && (
        <>
          <MuiLink href={whatsappUrl} target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 600 }}>
            WhatsApp
          </MuiLink>{' '}
          or{' '}
        </>
      )}
      <MuiLink href={instagramUrl} target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 600 }}>
        Instagram
      </MuiLink>
      .
    </p>
  );

  if (sent) {
    return (
      <Card role="status" sx={{ textAlign: 'center' }}>
        <Petals />
        <Empty
          title="Thank you, we have your request"
          text={`Your request number is #${sent.number}. We will contact you on ${sent.phone}.`}
          muggu={6}
        >
          <div className="mb-3 flex flex-wrap justify-center gap-3">
            <Button component={NextLink} href="/shop" variant="contained">
              Back to the shop
            </Button>
            <Button variant="outlined" color="inherit" onClick={startAgain}>
              Send another request
            </Button>
          </div>
          {chat}
        </Empty>
      </Card>
    );
  }

  return (
    <Card
      component="form"
      onSubmit={handleSubmit}
      {...formProps}
      className="grid gap-x-10 gap-y-4 p-4 md:grid-cols-2 md:p-6 lg:p-8"
    >
      <div className="flex min-w-0 flex-col gap-4">
        {artwork && (
          <p className="flex items-center gap-3 rounded-2xl bg-rice p-2.5">
            <img src={artwork.imageUrl} alt="" className="h-14 w-14 rounded-xl object-cover" />
            <span>
              Something like <strong>{artwork.title}</strong>
            </span>
            <input type="hidden" name="artworkId" value={artwork.id} />
          </p>
        )}

        <div className="grid grid-cols-[3fr_2fr] gap-3">
          {/* The list of the browser itself, so that it also checks that something is chosen. */}
          <TextField
            select
            label="What would you like?"
            required
            defaultValue={firstKind}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            {...errorProps('kind')}
          >
            <option value="" disabled>
              Please choose
            </option>
            {CUSTOM_ORDER_KINDS.map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </TextField>
          <TextField
            label="How many?"
            type="number"
            required
            defaultValue={1}
            slotProps={{ htmlInput: { inputMode: 'numeric', min: 1, max: 10000 } }}
            {...errorProps('quantity')}
          />
        </div>

        <TextField
          label="Your idea"
          required
          multiline
          minRows={4}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
          {...errorProps('idea', 'For example the design, colours, or a name to paint on it')}
        />

        <div>
          <Typography sx={{ mb: 0.75, fontWeight: 600 }}>Photos (optional, up to {MAX_CUSTOM_ORDER_PHOTOS})</Typography>
          <PhotoPicker
            photos={photos.map(({ preview }) => preview)}
            limit={MAX_CUSTOM_ORDER_PHOTOS}
            isAdding={step === 'adding'}
            onAdd={addPhotos}
            onRemove={removePhoto}
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Size (optional)"
            placeholder="8 x 10 inches"
            slotProps={{ htmlInput: { maxLength: 100 } }}
            {...errorProps('size')}
          />
          <TextField
            label="Needed by (optional)"
            type="date"
            slotProps={{ inputLabel: { shrink: true } }}
            {...errorProps('neededBy')}
          />
        </div>
        <div className="grid gap-x-3 gap-y-4 lg:grid-cols-2">
          <TextField
            label="Your name"
            required
            autoComplete="name"
            slotProps={{ htmlInput: { maxLength: 100 } }}
            {...errorProps('customerName')}
          />
          <TextField
            label="Mobile number"
            type="tel"
            required
            autoComplete="tel"
            placeholder="98765 43210"
            {...errorProps('phone')}
          />
        </div>
        <TextField
          label="Email (optional)"
          type="email"
          autoComplete="email"
          slotProps={{ htmlInput: { maxLength: 200 } }}
          {...errorProps('email')}
        />

        {/* A trap for bots. People never see it. */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

        {error && <Alert severity="error">{error}</Alert>}

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={step === 'adding'}
          loading={step === 'sending'}
          loadingPosition="end"
          endIcon={<ArrowForwardIcon />}
        >
          Send my request
        </Button>
        {chat}
      </div>
    </Card>
  );
}
