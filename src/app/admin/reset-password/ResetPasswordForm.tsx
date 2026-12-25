'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Loader2, Lock } from 'lucide-react';

export default function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState(token ? '' : 'This link is incomplete. Please use the full link from your email.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (response.ok) setIsDone(true);
      else setError(data.error);
    } catch {
      setError('Something went wrong. Please check your connection and try again.');
    }
    setIsLoading(false);
  };

  const fields = [
    { id: 'new-password', label: 'New Password', value: password, onChange: setPassword },
    { id: 'confirm-password', label: 'Repeat New Password', value: confirmPassword, onChange: setConfirmPassword },
  ];

  return (
    <div className="min-h-[85vh] w-full flex flex-col items-center justify-center bg-background px-4 md:px-0">
      <div className="max-w-sm w-full bg-brand-card rounded-3xl p-8 border border-[#EAE3DB] shadow-xs space-y-6">
        <h1 className="text-center text-2xl font-serif text-brand-dark">Choose a New Password</h1>

        {error && (
          <div role="alert" className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-100 text-center font-medium">
            {error}
          </div>
        )}

        {isDone ? (
          <div role="status" className="bg-green-50 text-green-700 text-xs p-3 rounded-lg border border-green-100 text-center font-medium">
            Your password has been changed. You can now sign in with it.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map((field) => (
              <div key={field.id} className="space-y-2">
                <label htmlFor={field.id} className="text-xs uppercase tracking-wider text-brand-dark/70 font-semibold block">
                  {field.label}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/40" />
                  <input
                    id={field.id}
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    className="w-full bg-brand-light border border-[#EAE3DB] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-hidden focus:border-brand-accent text-brand-dark"
                  />
                </div>
              </div>
            ))}
            <button
              type="submit"
              disabled={isLoading || !token}
              className="w-full bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-60 text-white text-xs font-bold tracking-widest uppercase py-3.5 rounded-full transition-all duration-300 shadow-xs flex items-center justify-center cursor-pointer"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Save Password</span>}
            </button>
          </form>
        )}

        <div className="flex justify-center gap-4 text-xs">
          <Link href="/admin/login" className="text-brand-accent hover:underline">
            Go to Login
          </Link>
          {!isDone && (
            <Link href="/admin/forgot-password" className="text-brand-accent hover:underline">
              Get a New Link
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
