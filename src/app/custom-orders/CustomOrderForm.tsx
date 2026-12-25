'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';
import PhotoPicker from '@/components/ui/PhotoPicker';
import { sendForm } from '@/lib/send-json';
import { CUSTOM_ORDER_KINDS, MAX_CUSTOM_ORDER_PHOTOS } from '@/lib/shop';
import { shrinkPhoto } from '@/lib/shrink-photo';

const INPUT_CLASS =
  'w-full bg-brand-light border border-[#EAE3DB] rounded-xl px-4 py-3 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark';
const LINK_CLASS = 'text-brand-accent font-semibold hover:underline';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="block text-xs font-semibold text-brand-dark/70">{label}</span>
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
    <p className="text-sm text-brand-dark/70">
      Rather chat? Message us on{' '}
      {whatsappUrl && (
        <>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
            WhatsApp
          </a>{' '}
          or{' '}
        </>
      )}
      <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
        Instagram
      </a>
      .
    </p>
  );

  if (sent) {
    return (
      <div className="bg-brand-card border border-[#EAE3DB] rounded-2xl p-8 text-center space-y-4">
        <CheckCircle2 className="w-10 h-10 mx-auto text-brand-accent" />
        <h2 className="font-serif text-2xl text-brand-dark">Thank you, we have your request</h2>
        <p role="status" className="text-sm text-brand-dark/70">
          Your request number is <strong>#{sent.number}</strong>. We will contact you on {sent.phone}.
        </p>
        {chat}
        <div className="flex justify-center gap-6 text-sm">
          <Link href="/" className={LINK_CLASS}>
            Back to the shop
          </Link>
          <button type="button" onClick={startAgain} className={`${LINK_CLASS} cursor-pointer`}>
            Send another request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-brand-card border border-[#EAE3DB] rounded-2xl p-5 md:p-8 space-y-6"
    >
      {artwork && (
        <div className="flex items-center gap-4 bg-brand-light border border-[#EAE3DB] rounded-xl p-3 text-sm text-brand-dark/80">
          <img src={artwork.imageUrl} alt="" className="w-14 h-14 rounded-lg object-cover" />
          <span>
            Something like <strong className="text-brand-dark">{artwork.title}</strong>
          </span>
          <input type="hidden" name="artworkId" value={artwork.id} />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="What would you like?">
          <select name="kind" required defaultValue={firstKind} className={INPUT_CLASS}>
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
            className={INPUT_CLASS}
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
          className={INPUT_CLASS}
        />
      </Field>

      <div className="space-y-2">
        <span className="block text-xs font-semibold text-brand-dark/70">
          Photos (optional, up to {MAX_CUSTOM_ORDER_PHOTOS})
        </span>
        <PhotoPicker
          photos={photos.map(({ preview }) => preview)}
          limit={MAX_CUSTOM_ORDER_PHOTOS}
          isAdding={step === 'adding'}
          onAdd={addPhotos}
          onRemove={removePhoto}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Size (optional)">
          <input name="size" maxLength={100} placeholder="e.g. 8 x 10 inches" className={INPUT_CLASS} />
        </Field>
        <Field label="Needed by (optional)">
          <input name="neededBy" type="date" className={INPUT_CLASS} />
        </Field>
        <Field label="Your name">
          <input name="customerName" required maxLength={100} autoComplete="name" className={INPUT_CLASS} />
        </Field>
        <Field label="Mobile number">
          <input
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="98765 43210"
            className={INPUT_CLASS}
          />
        </Field>
        <Field label="Email (optional)">
          <input name="email" type="email" maxLength={200} autoComplete="email" className={INPUT_CLASS} />
        </Field>
      </div>

      {/* A trap for bots. People never see it. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      {error && (
        <p role="alert" className="bg-red-50 text-red-700 border border-red-100 text-sm rounded-lg p-3">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={step !== 'form'}
        className="w-full bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 text-white text-xs font-bold tracking-widest uppercase py-4 rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer"
      >
        {step === 'sending' && <Loader2 className="w-4 h-4 animate-spin" />}
        Send my request
      </button>
      {chat}
    </form>
  );
}
