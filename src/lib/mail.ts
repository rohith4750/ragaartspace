import nodemailer, { type Transporter } from 'nodemailer';
import type { CustomOrder, Order, OrderItem, Shipment } from '@prisma/client';
import { courierTrackingUrl } from '@/lib/couriers';
import { formatDate } from '@/lib/dates';
import { formatRupees } from '@/lib/money';
import { orderNumber } from '@/lib/order-status';
import { adminUrl, shopUrl } from '@/lib/site';

type OrderWithItems = Order & { items: OrderItem[] };

let cachedTransporter: { key: string; client: Transporter } | null = null;

function getTransporter(user: string, pass: string) {
  const key = `${user}:${pass.length}`;
  if (cachedTransporter?.key === key) return cachedTransporter.client;
  const client = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  cachedTransporter = { key, client };
  return client;
}

/** Strips HTML tags to provide a clean plain-text fallback for email clients. */
function toPlainText(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** The customer's own link to an order. It works without an account, so only email it to them. */
export function customerOrderUrl(order: { id: string; accessToken: string }) {
  return shopUrl(`/orders/${order.id}?token=${order.accessToken}`);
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
    const transporter = getTransporter(user, pass);
    await transporter.sendMail({
      from: `"Raaga Artspace" <${user}>`,
      replyTo: user,
      to: message.to,
      subject: message.subject,
      text: toPlainText(message.html),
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
    <div style="font-family: Arial, sans-serif; background-color: #fff6e6; color: #2b1714; max-width: 600px; margin: 0 auto; border-radius: 20px; overflow: hidden;">
      <h2 style="margin: 0; padding: 20px; text-align: center; letter-spacing: 3px; background-color: #7e1d17; color: #fff6e6; border-bottom: 6px solid #f4b81c;">
        RAAGA Artspace
      </h2>
      <div style="padding: 20px 24px;">
        ${content}
        <p style="font-size: 13px; line-height: 1.6; text-align: center; border-top: 1px solid #ebdcc6; padding-top: 16px;">
          ${footer}<br />
          © ${new Date().getFullYear()} Raaga Artspace
        </p>
      </div>
    </div>
  `;
}

function paragraph(html: string) {
  return `<p style="font-size: 16px; line-height: 1.6;">${html}</p>`;
}

function card(title: string, html: string) {
  return `
    <div style="background-color: #ffffff; padding: 18px 20px; border-radius: 16px; border: 1px solid #ebdcc6; margin: 20px 0;">
      <h3 style="margin: 0 0 8px; font-size: 18px;">${title}</h3>
      ${html}
    </div>
  `;
}

function table(rows: [label: string, value: string][]) {
  const cells = rows.map(
    ([label, value]) => `
      <tr>
        <td style="padding: 8px 0;">${label}</td>
        <td style="padding: 8px 0; text-align: right; font-weight: bold;">${value}</td>
      </tr>`
  );
  return `<table style="width: 100%; border-collapse: collapse; font-size: 15px;">${cells.join('')}</table>`;
}

function button(label: string, url: string) {
  return `
    <div style="text-align: center; margin: 24px 0;">
      <a href="${url}" style="background-color: #a8231b; color: #fff6e6; padding: 14px 28px; border-radius: 50px; text-decoration: none; font-size: 16px; font-weight: bold; display: inline-block;">${label}</a>
    </div>
  `;
}

function itemRows(items: OrderItem[]): [string, string][] {
  return items.map((item) => {
    const details = [item.dimensions, item.finish].filter(Boolean).join(', ');
    return [
      `${escapeHtml(item.title)} × ${item.quantity}<br /><span style="font-size: 13px;">${escapeHtml(details)}</span>`,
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
    html: layout(content + button('Open dashboard', adminUrl(`/dashboard/${page}`)), ''),
    attachments,
  });
}

// --- Emails ---

export async function sendOrderEmail(order: OrderWithItems) {
  const number = orderNumber(order.id);
  const url = customerOrderUrl(order);
  const paymentRows: [string, string][] = order.razorpayPaymentId
    ? [['Payment ID', escapeHtml(order.razorpayPaymentId)]]
    : [];
  const details =
    card(
      `Order details (#${number})`,
      table([...itemRows(order.items), ...paymentRows, ['Total paid', formatRupees(order.amount)]])
    ) +
    card(
      'Delivery',
      `<div style="font-size: 15px; line-height: 1.6;">${escapeHtml(order.address)}<br />${escapeHtml(order.phone)}</div>`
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

export async function sendProcessingEmail(order: OrderWithItems) {
  const number = orderNumber(order.id);
  const url = customerOrderUrl(order);
  await send({
    to: order.email,
    subject: `Raaga Artspace - Preparing Your Order #${number}`,
    html: layout(
      greeting(order) +
        paragraph('Our studio has started preparing and packing your artwork with care. We will email you again with your tracking number as soon as it ships.') +
        card(`Items being prepared (#${number})`, table(itemRows(order.items))) +
        button('View your order', url)
    ),
    link: url,
  });
}

export async function sendShippingEmail(order: OrderWithItems, shipment: Shipment) {
  const url = customerOrderUrl(order);
  const trackUrl = courierTrackingUrl(shipment.courierPartner, shipment.trackingId);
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
            ['Tracking ID', `<a href="${escapeHtml(trackUrl)}" style="color: #a8231b;">${escapeHtml(shipment.trackingId)}</a>`],
          ])
        ) +
        card('Delivery address', `<div style="font-size: 15px; line-height: 1.6;">${escapeHtml(order.address)}</div>`) +
        button('Track package', trackUrl) +
        paragraph(`<span style="font-size: 13px;">Or <a href="${escapeHtml(url)}" style="color: #a8231b;">view your order & invoice</a> on our website.</span>`)
    ),
    link: url,
  });
}

export async function sendOutForDeliveryEmail(order: OrderWithItems, shipment: Shipment) {
  const number = orderNumber(order.id);
  const url = customerOrderUrl(order);
  const trackUrl = courierTrackingUrl(shipment.courierPartner, shipment.trackingId);
  await send({
    to: order.email,
    subject: `Raaga Artspace - Out for Delivery #${number}`,
    html: layout(
      greeting(order) +
        paragraph(`Your Raaga Artspace parcel is out for delivery today with <strong>${escapeHtml(shipment.courierPartner)}</strong>. Please keep your phone reachable.`) +
        card(
          'Delivery details',
          table([
            ['Tracking ID', escapeHtml(shipment.trackingId)],
            ['Address', escapeHtml(order.address)],
            ['Phone', escapeHtml(order.phone)],
          ])
        ) +
        button('Track delivery', trackUrl)
    ),
    link: url,
  });
}

export async function sendDeliveredEmail(order: OrderWithItems) {
  const number = orderNumber(order.id);
  const url = customerOrderUrl(order);
  await send({
    to: order.email,
    subject: `Raaga Artspace - Order Delivered #${number}`,
    html: layout(
      greeting(order) +
        paragraph('Your artwork has been delivered! We hope it brings calm and warmth to your home.') +
        card(`Delivered order (#${number})`, table(itemRows(order.items))) +
        paragraph('If anything arrived damaged or is not quite right, you can request a return within 7 days from your order page.') +
        button('View order & invoice', url)
    ),
    link: url,
  });
}

export async function sendRefundProcessedEmail(order: Order, amount: number, refundId?: string | null) {
  const number = orderNumber(order.id);
  const url = customerOrderUrl(order);
  const rows: [string, string][] = [
    ['Order', `#${number}`],
    ['Refund amount', formatRupees(amount)],
    ...(refundId ? [['Refund ID', escapeHtml(refundId)] as [string, string]] : []),
  ];
  await send({
    to: order.email,
    subject: `Raaga Artspace - Refund Processed #${number}`,
    html: layout(
      greeting(order) +
        paragraph(`Your refund of <strong>${formatRupees(amount)}</strong> has been processed. Depending on your bank or UPI app, it usually appears within 5 to 7 working days.`) +
        card('Refund details', table(rows)) +
        button('View your order', url)
    ),
    link: url,
  });
}

export async function sendWelcomeEmail(name: string, email: string) {
  const url = shopUrl('/shop');
  await send({
    to: email,
    subject: 'Welcome to Raaga Artspace',
    html: layout(
      paragraph(`Dear <strong>${escapeHtml(name)}</strong>,`) +
        paragraph('Welcome to Raaga Artspace! Your account is ready. You can now track orders, save favourites to your wishlist, and view invoices anytime.') +
        button('Explore the shop', url)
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
  const url = adminUrl(`/admin/reset-password?token=${encodeURIComponent(token)}`);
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
