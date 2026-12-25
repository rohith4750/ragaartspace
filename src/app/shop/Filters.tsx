'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface ChecksProps {
  title: string;
  options: string[];
  chosen: string[];
  onChange: (chosen: string[]) => void;
}

export function Checks({ title, options, chosen, onChange }: ChecksProps) {
  return (
    <fieldset>
      <legend className="title-small">{title}</legend>
      {options.map((option) => (
        <label key={option} className="flex min-h-11 cursor-pointer items-center gap-2.5 font-medium">
          <input
            type="checkbox"
            checked={chosen.includes(option)}
            onChange={(e) =>
              onChange(e.target.checked ? [...chosen, option] : chosen.filter((other) => other !== option))
            }
            className="h-5 w-5 shrink-0 accent-kumkum"
          />
          {option}
        </label>
      ))}
    </fieldset>
  );
}

/** A button with a small panel below it. It closes when you go somewhere else. */
export function Dropdown({ label, count, children }: { label: string; count: number; children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div
      className="relative"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setIsOpen(false)}
      onKeyDown={(e) => e.key === 'Escape' && setIsOpen(false)}
    >
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-ink/25 bg-white px-4 font-semibold"
      >
        {label}{count > 0 && ` (${count})`}
        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        // It can have the focus, so a click between the boxes does not close it.
        <div tabIndex={-1} className="card absolute right-0 top-full z-20 mt-2 w-60 p-4 shadow-2xl outline-none">
          {children}
        </div>
      )}
    </div>
  );
}
