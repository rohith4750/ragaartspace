'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2 } from 'lucide-react';
import Empty from '@/components/ui/Empty';
import Petals from '@/components/ui/Petals';
import PhotoPicker from '@/components/ui/PhotoPicker';
import { sendForm } from '@/lib/send-json';
import { CUSTOM_ORDER_KINDS, MAX_CUSTOM_ORDER_PHOTOS } from '@/lib/shop';
import { shrinkPhoto } from '@/lib/shrink-photo';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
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
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="link">
            WhatsApp
          </a>{' '}
          or{' '}
        </>
      )}
      <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="link">
        Instagram
      </a>
      .
    </p>
  );

  if (sent) {
    return (
      <div role="status" className="card text-center">
        <Petals />
        <Empty
          title="Thank you, we have your request"
          text={`Your request number is #${sent.number}. We will contact you on ${sent.phone}.`}
          muggu={6}
        >
          <div className="mb-3 flex flex-wrap justify-center gap-3">
            <Link href="/shop" className="btn btn-red">
              Back to the shop
            </Link>
            <button type="button" onClick={startAgain} className="btn btn-line">
              Send another request
            </button>
          </div>
          {chat}
        </Empty>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card grid gap-x-10 gap-y-4 p-4 md:grid-cols-2 md:p-6 lg:p-8">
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
          <Field label="What would you like?">
            <select name="kind" required defaultValue={firstKind} className="field">
              <option value="" disabled>
                Please choose
              </option>
              {CUSTOM_ORDER_KINDS.map((kind) => (
                <option key={kind}>{kind}</option>
              ))}
            </select>
          </Field>
          <Field label="How many?">
            <input
              name="quantity"
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={10000}
              defaultValue={1}
              className="field"
            />
          </Field>
        </div>

        <Field label="Your idea">
          <textarea
            name="idea"
            required
            rows={4}
            maxLength={2000}
            placeholder="For example the design, colours, or a name to paint on it"
            className="field block"
          />
        </Field>

        <div>
          <span className="label">Photos (optional, up to {MAX_CUSTOM_ORDER_PHOTOS})</span>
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
          <Field label="Size (optional)">
            <input name="size" maxLength={100} placeholder="8 x 10 inches" className="field" />
          </Field>
          <Field label="Needed by (optional)">
            <input name="neededBy" type="date" className="field" />
          </Field>
        </div>
        <div className="grid gap-x-3 gap-y-4 lg:grid-cols-2">
          <Field label="Your name">
            <input name="customerName" required maxLength={100} autoComplete="name" className="field" />
          </Field>
          <Field label="Mobile number">
            <input
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              placeholder="98765 43210"
              className="field"
            />
          </Field>
        </div>
        <Field label="Email (optional)">
          <input name="email" type="email" maxLength={200} autoComplete="email" className="field" />
        </Field>

        {/* A trap for bots. People never see it. */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

        {error && (
          <p role="alert" className="problem">
            {error}
          </p>
        )}

        <button type="submit" disabled={step !== 'form'} className="btn btn-red w-full">
          Send my request
          {step === 'sending' ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
        </button>
        {chat}
      </div>
    </form>
  );
}
