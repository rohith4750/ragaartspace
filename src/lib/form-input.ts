import { UserError } from '@/lib/api-error';

// Checks for what people type into forms. The message of a UserError is shown to them.

export function requiredText(value: unknown, name: string, maxLength: number) {
  // Forms send a line break as two characters. Count and save it as one.
  const text = typeof value === 'string' ? value.trim().replace(/\r\n/g, '\n') : '';
  if (!text) throw new UserError(`Please enter your ${name}.`);
  if (text.length > maxLength) throw new UserError(`Your ${name} is too long.`);
  return text;
}

export function readEmail(value: unknown) {
  const email = requiredText(value, 'email address', 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new UserError('Please enter a valid email address.');
  }
  return email;
}

/** Accepts 98765 43210, 098765 43210 and +91 98765 43210. Returns +919876543210. */
export function readPhone(value: unknown) {
  const phone = requiredText(value, 'phone number', 30)
    .replace(/\D/g, '')
    .replace(/^(?:91|0)(?=\d{10}$)/, '');
  if (!/^[6-9]\d{9}$/.test(phone)) {
    throw new UserError('Please enter a valid 10-digit Indian mobile number.');
  }
  return `+91${phone}`;
}

/** Tidies a list of short texts: no blanks, no repeats and at most `limit` of them. */
export function readTextList(value: unknown, limit: number) {
  const texts: unknown[] = Array.isArray(value) ? value : [];
  const tidy = texts.flatMap((text) => (typeof text === 'string' && text.trim() ? [text.trim()] : []));
  return [...new Set(tidy)].slice(0, limit);
}
