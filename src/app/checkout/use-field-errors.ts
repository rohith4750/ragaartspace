'use client';

import { useState } from 'react';

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/**
 * Shows what is wrong with a field below it, instead of in a balloon of the browser. The browser
 * still does the checking. Every field needs a name.
 */
export function useFieldErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  return {
    formProps: {
      onInvalidCapture: (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const field = e.target as Field;
        const text =
          field.validity.patternMismatch && field.title
            ? `Please enter a ${field.title}`
            : field.validationMessage;
        setErrors((current) => ({ ...current, [field.name]: text }));
        const first = [...e.currentTarget.elements].find(
          (element) => element.matches('input, textarea, select') && !(element as Field).validity.valid
        );
        if (first === field) field.focus();
      },
      onChangeCapture: (e: React.FormEvent<HTMLFormElement>) => {
        const { name } = e.target as Field;
        setErrors((current) => (current[name] ? { ...current, [name]: '' } : current));
      },
    },
    /** The props that show the problem of one field, or its hint if there is no problem. */
    errorProps: (name: string, hint?: React.ReactNode) => ({
      name,
      error: Boolean(errors[name]),
      helperText: errors[name] || hint,
    }),
  };
}
