import nodemailer from 'nodemailer';
import type { CustomOrder, Order, OrderItem, Shipment } from '@prisma/client';
import { formatDate } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import { orderNumber } from '@/lib/order-status';

type OrderWithItems = Order & { items: OrderItem[] };

const siteUrl = () => process.env.NEXTAUTH_URL || 'http://localhost:3000';

/** The customer's own link to an order. It works without an account, so only email it to them. */
export function customerOrderUrl(order: { id: string; accessToken: string }) {
  return `${siteUrl()}/orders/${order.id}?token=${order.accessToken}`;
}

/** Customers type their own name and address, so never put them in an email as raw HTML. */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface Attachment {
  filename: string;
  content: Buffer;
}

async function send(message: {
  to: string;
  subject: string;
  html: string;
  link?: string;
  attachments?: Attachment[];
}) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    console.log(`[Email not sent] GMAIL_USER and GMAIL_APP_PASSWORD are not set. "${message.subject}"`);
    // Links open private pages, so only print them on a developer's machine.
    if (message.link && process.env.NODE_ENV !== 'production') {
      console.log(`[Email not sent] Link: ${message.link}`);
    }
    return;
  }

  try {
    const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
    await transporter.sendMail({
      from: `"Raaga Artspace" <${user}>`,
      to: message.to,
      subject: message.subject,
      html: message.html,
      attachments: message.attachments,
    });
  } catch (error) {
    console.error(`[Email failed] "${message.subject}"`, error);
  }
}

// --- Building blocks ---

function layout(content: string, footer = 'For any questions, please reply to this email.') {
  return `
    <div style="font-family: 'Playfair Display', Georgia, serif; background-color: #F8F4EF; padding: 40px; color: #3E3E3E; max-width: 600px; margin: 0 auto; border-radius: 20px;">
      <h2 style="text-align: center; letter-spacing: 2px; border-bottom: 1px solid #EAE3DB; padding-bottom: 20px; margin-bottom: 30px;">
        RAAGA Artspace
      </h2>
      ${content}
      <p style="font-size: 12px; text-align: center; color: #888; margin-top: 40px; border-top: 1px solid #EAE3DB; padding-top: 20px;">
        ${footer}<br />
        © ${new Date().getFullYear()} Raaga Artspace. Art that calms the mind and soothes the soul.
      </p>
    </div>
  `;
}

function paragraph(html: string) {
  return `<p style="font-size: 14px; line-height: 1.6; color: #555;">${html}</p>`;
}

function card(title: string, html: string) {
  return `
    <div style="background-color: #FFFFFF; padding: 25px; border-radius: 15px; border: 1px solid #EAE3DB; margin: 30px 0;">
      <h3 style="margin-top: 0; border-bottom: 1px dashed #EAE3DB; padding-bottom: 10px; font-size: 16px; text-transform: uppercase; letter-spacing: 1px;">${title}</h3>
      ${html}
    </div>
  `;
}

function table(rows: [label: string, value: string][]) {
  const cells = rows.map(
    ([label, value]) => `
      <tr>
        <td style="padding: 8px 0; color: #777;">${label}</td>
        <td style="padding: 8px 0; text-align: right; font-weight: bold;">${value}</td>
      </tr>`
  );
  return `<table style="width: 100%; border-collapse: collapse; font-size: 14px;">${cells.join('')}</table>`;
}

function button(label: string, url: string) {
  return `
    <div style="text-align: center; margin: 35px 0;">
      <a href="${url}" style="background-color: #A3B18A; color: white; padding: 14px 28px; border-radius: 50px; text-decoration: none; font-size: 14px; font-weight: bold; letter-spacing: 1px; display: inline-block;">${label}</a>
    </div>
  `;
}

function itemRows(items: OrderItem[]): [string, string][] {
  return items.map((item) => {
    const details = [item.dimensions, item.finish].filter(Boolean).join(', ');
    return [
      `${escapeHtml(item.title)} × ${item.quantity}<br /><span style="font-size: 12px;">${escapeHtml(details)}</span>`,
      formatRupees(item.unitPrice * item.quantity),
    ];
  });
}

const greeting = (order: Order) => paragraph(`Dear <strong>${escapeHtml(order.customerName)}</strong>,`);

/** Sends a copy to the shop's own inbox, linking to the dashboard instead of the customer's page. */
async function notifyShop(subject: string, content: string, page: string, attachments?: Attachment[]) {
  const shopInbox = process.env.GMAIL_USER;
  if (!shopInbox) return;
  await send({
    to: shopInbox,
    subject,
    html: layout(content + button('Open dashboard', `${siteUrl()}/dashboard/${page}`), ''),
    attachments,
  });
}

// --- Emails ---

export async function sendOrderEmail(order: OrderWithItems) {
  const number = orderNumber(order.id);
  const url = customerOrderUrl(order);
  const details =
    card(
      `Order details (#${number})`,
      table([...itemRows(order.items), ['Total paid', formatRupees(order.amount)]])
    ) +
    card(
      'Delivery',
      `<div style="font-size: 13px; line-height: 1.6;">${escapeHtml(order.address)}<br />${escapeHtml(order.phone)}</div>`
    );

  await send({
    to: order.email,
    subject: `Raaga Artspace - Order Confirmed #${number}`,
    html: layout(
      greeting(order) +
        paragraph('Thank you for your order. We have received your payment and will start preparing your art.') +
        details +
        button('View your order', url)
    ),
    link: url,
  });
  await notifyShop(
    `[New order] #${number} for ${formatRupees(order.amount)}`,
    paragraph(`New paid order from <strong>${escapeHtml(order.customerName)}</strong> (${escapeHtml(order.email)}).`) +
      details,
    'orders'
  );
}

export async function sendShippingEmail(order: OrderWithItems, shipment: Shipment) {
  const url = customerOrderUrl(order);
  await send({
    to: order.email,
    subject: `Your Raaga Artspace Order has Shipped! #${orderNumber(order.id)}`,
    html: layout(
      greeting(order) +
        paragraph('Exciting news! Your artwork has been carefully packed and is on its way to you.') +
        card(
          'Shipment details',
          table([
            ...order.items.map((item): [string, string] => [escapeHtml(item.title), `× ${item.quantity}`]),
            ['Courier', escapeHtml(shipment.courierPartner)],
            ['Tracking ID', escapeHtml(shipment.trackingId)],
          ])
        ) +
        card('Delivery address', `<div style="font-size: 13px; line-height: 1.6;">${escapeHtml(order.address)}</div>`) +
        button('Track order and view invoice', url)
    ),
    link: url,
  });
}

export async function sendCancellationEmail(order: OrderWithItems, refundAmount: number) {
  const number = orderNumber(order.id);
  const url = customerOrderUrl(order);
  const refundNote =
    refundAmount > 0
      ? `Your refund of <strong>${formatRupees(refundAmount)}</strong> is on its way. Banks usually take 5 to 7 working days to show it.`
      : 'You were not charged for this order.';
  const reason = order.cancelReason ? paragraph(`Reason: ${escapeHtml(order.cancelReason)}`) : '';

  await send({
    to: order.email,
    subject: `Raaga Artspace - Order Cancelled #${number}`,
    html: layout(
      greeting(order) +
        paragraph(`Your order #${number} has been cancelled. ${refundNote}`) +
        reason +
        card('Cancelled items', table(itemRows(order.items))) +
        button('View your order', url)
    ),
    link: url,
  });
  await notifyShop(
    `[Cancelled] Order #${number}`,
    paragraph(`Order #${number} from <strong>${escapeHtml(order.customerName)}</strong> has been cancelled.`) + reason,
    'orders'
  );
}

export async function sendNewReturnEmail(order: Order, reason: string) {
  const number = orderNumber(order.id);
  await notifyShop(
    `[Return request] Order #${number}`,
    paragraph(`<strong>${escapeHtml(order.customerName)}</strong> has asked to return items from order #${number}.`) +
      paragraph(`Reason: ${escapeHtml(reason)}`),
    'returns'
  );
}

export async function sendReturnUpdateEmail(
  order: Order,
  update: { headline: string; note?: string | null }
) {
  const url = customerOrderUrl(order);
  await send({
    to: order.email,
    subject: `Raaga Artspace - Update on your return for #${orderNumber(order.id)}`,
    html: layout(
      greeting(order) +
        paragraph(escapeHtml(update.headline)) +
        (update.note ? card('Note from the studio', paragraph(escapeHtml(update.note))) : '') +
        button('View your order', url)
    ),
    link: url,
  });
}

export async function sendCustomOrderEmails(customOrder: CustomOrder, photos: { data: Uint8Array }[]) {
  const number = orderNumber(customOrder.id);
  const { kind, quantity, idea, size, neededBy, similarTo, customerName, phone, email } = customOrder;

  if (email) {
    // Anyone can type any email address into the form, so this repeats none of their own words.
    await send({
      to: email,
      subject: `Raaga Artspace - We received your custom order request #${number}`,
      html: layout(
        paragraph('Hello,') +
          paragraph(
            `Thank you for your request (${escapeHtml(kind)}, quantity ${quantity}). We will reply with a price and a date.`
          )
      ),
    });
  }

  const optional: [string, string | null][] = [
    ['Size', size],
    ['Needed by', neededBy && formatDate(neededBy)],
    ['Similar to', similarTo],
    ['Email', email],
  ];
  const rows: [string, string][] = [
    ['What', escapeHtml(kind)],
    ['Quantity', String(quantity)],
    ['Name', escapeHtml(customerName)],
    ['Phone', escapeHtml(phone)],
    ...optional.flatMap(([label, value]): [string, string][] => (value ? [[label, escapeHtml(value)]] : [])),
  ];
  await notifyShop(
    `[Custom order] ${quantity} × ${kind} #${number}`,
    card(`Custom order request (#${number})`, table(rows)) +
      card('Their idea', paragraph(escapeHtml(idea).replace(/\n/g, '<br />'))),
    'custom-orders',
    photos.map(({ data }, i) => ({ filename: `photo-${i + 1}.jpg`, content: Buffer.from(data) }))
  );
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const url = `${siteUrl()}/admin/reset-password?token=${encodeURIComponent(token)}`;
  await send({
    to: email,
    subject: 'Raaga Artspace - Password Reset',
    html: layout(
      paragraph('A password reset was requested for your Raaga Artspace admin account.') +
        paragraph('Use the button below to choose a new password. The link works once and expires in 1 hour.') +
        button('Choose a new password', url),
      'If you did not ask for this, you can safely ignore this email.'
    ),
    link: url,
  });
}
