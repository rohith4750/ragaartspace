import { after } from 'next/server';
import { UserError } from '@/lib/api-error';
import { readEmail, readPhone, requiredText } from '@/lib/form-input';
import { sendCustomOrderEmails } from '@/lib/mail';
import { CUSTOM_ORDER_STATUS } from '@/lib/order-status';
import { prisma } from '@/lib/prisma';
import { CUSTOM_ORDER_KINDS, MAX_CUSTOM_ORDER_PHOTOS } from '@/lib/shop';

const DAY = 24 * 60 * 60 * 1000;
const MAX_PHOTO_BYTES = 1_300_000;
/** Vercel does not accept anything above 4.5 MB. */
export const MAX_REQUEST_BYTES = 4_400_000;

// Anyone can send this form, so stop one person, or a bot, from filling the database.
const DAILY_LIMIT_PER_CUSTOMER = 5;
const DAILY_LIMIT = 100;

/** The day the customer needs it by, from a date field such as 2027-01-14. */
function readNeededBy(value: unknown) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00Z`);
  const daysAway = (date.getTime() - Date.now()) / DAY;
  if (!(daysAway > 0 && daysAway < 730)) {
    throw new UserError('Please choose a date in the future, or leave it empty.');
  }
  return date;
}

function readDetails(form: FormData) {
  const kind = requiredText(form.get('kind'), 'choice', 50);
  if (!CUSTOM_ORDER_KINDS.includes(kind)) {
    throw new UserError('Please choose what you would like from the list.');
  }
  const quantity = Number(form.get('quantity'));
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10_000) {
    throw new UserError('Please enter how many you need.');
  }

  return {
    kind,
    idea: requiredText(form.get('idea'), 'idea', 2000),
    quantity,
    size: form.get('size') ? requiredText(form.get('size'), 'size', 100) : null,
    neededBy: readNeededBy(form.get('neededBy')),
    customerName: requiredText(form.get('customerName'), 'name', 100),
    phone: readPhone(form.get('phone')),
    email: form.get('email') ? readEmail(form.get('email')) : null,
  };
}

async function readPhotos(form: FormData) {
  const files = form.getAll('photos');
  if (files.length > MAX_CUSTOM_ORDER_PHOTOS) {
    throw new UserError(`Please send no more than ${MAX_CUSTOM_ORDER_PHOTOS} photos.`);
  }
  return Promise.all(
    files.map(async (file) => {
      const data = file instanceof File ? new Uint8Array(await file.arrayBuffer()) : new Uint8Array();
      // Our page turns every photo into a small JPEG, so anything else did not come from it.
      const isJpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
      if (!isJpeg || data.length > MAX_PHOTO_BYTES) {
        throw new UserError('We could not use one of your photos. Please try another one.');
      }
      return { data };
    })
  );
}

/** Saves a request from the custom order page and tells the studio about it. */
export async function createCustomOrder(form: FormData) {
  const details = readDetails(form);
  const photos = await readPhotos(form);

  const today = { createdAt: { gt: new Date(Date.now() - DAY) } };
  const sameCustomer = [{ phone: details.phone }, ...(details.email ? [{ email: details.email }] : [])];
  const [fromEveryone, fromCustomer] = await Promise.all([
    prisma.customOrder.count({ where: today }),
    prisma.customOrder.count({ where: { ...today, OR: sameCustomer } }),
  ]);
  if (fromEveryone >= DAILY_LIMIT || fromCustomer >= DAILY_LIMIT_PER_CUSTOMER) {
    throw new UserError(
      'We have already received many requests today. Please send us a message on Instagram instead.',
      429
    );
  }

  const artworkId = form.get('artworkId');
  const artwork =
    typeof artworkId === 'string'
      ? await prisma.artwork.findUnique({ where: { id: artworkId } })
      : null;

  const customOrder = await prisma.customOrder.create({
    data: { ...details, similarTo: artwork?.title, photos: { create: photos } },
  });
  after(() => sendCustomOrderEmails(customOrder, photos));
  return customOrder;
}

/** Saves what the studio changed on the dashboard. */
export async function updateCustomOrder(id: string, { status, note }: Record<string, unknown>) {
  if (!Object.values<unknown>(CUSTOM_ORDER_STATUS).includes(status)) {
    throw new UserError('Unknown status.');
  }
  await prisma.customOrder.update({
    where: { id },
    data: {
      status: status as string,
      note: typeof note === 'string' ? note.trim().slice(0, 2000) || null : undefined,
    },
  });
}
