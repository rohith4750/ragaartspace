import type { Prisma } from '@prisma/client';

/**
 * Seller details from the environment. GST is only charged when every GST
 * setting is present; otherwise the shop issues a plain invoice without tax.
 */
function getSeller() {
  const { SHOP_LEGAL_NAME, SHOP_ADDRESS, SHOP_STATE, SHOP_GSTIN, SHOP_HSN_CODE, SHOP_GST_RATE } =
    process.env;

  const gstRate = SHOP_GST_RATE ? Number(SHOP_GST_RATE) : NaN;
  const hasGst = Boolean(SHOP_GSTIN && SHOP_HSN_CODE && SHOP_STATE && gstRate >= 0);
  if (SHOP_GSTIN && !hasGst) {
    console.warn(
      'SHOP_GSTIN is set but SHOP_STATE, SHOP_HSN_CODE or SHOP_GST_RATE is missing, so invoices are issued without GST.'
    );
  }

  return {
    sellerName: SHOP_LEGAL_NAME || 'Raaga Artspace',
    sellerAddress: SHOP_ADDRESS || null,
    sellerState: SHOP_STATE || null,
    gstin: hasGst ? SHOP_GSTIN : null,
    hsnCode: hasGst ? SHOP_HSN_CODE : null,
    gstRate: hasGst ? gstRate : null,
  };
}

/** India's financial year in Indian time, April to March: "26-27". */
export function financialYear(date: Date) {
  const inIndia = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  const year = inIndia.getUTCFullYear();
  const start = inIndia.getUTCMonth() >= 3 ? year : year - 1;
  return `${String(start).slice(-2)}-${String(start + 1).slice(-2)}`;
}

/**
 * Gives an order its invoice, or returns the one it already has. GST rules need
 * numbers with no gaps, so this runs inside the transaction that ships the order:
 * if that fails, the number is not used up.
 */
export async function issueInvoice(tx: Prisma.TransactionClient, orderId: string) {
  const existing = await tx.invoice.findUnique({ where: { orderId } });
  if (existing) return existing;

  const issuedAt = new Date();
  const year = financialYear(issuedAt);
  const { lastNumber } = await tx.invoiceCounter.upsert({
    where: { financialYear: year },
    create: { financialYear: year, lastNumber: 1 },
    update: { lastNumber: { increment: 1 } },
  });

  return tx.invoice.create({
    data: {
      orderId,
      number: `RA/${year}/${String(lastNumber).padStart(4, '0')}`,
      issuedAt,
      ...getSeller(),
    },
  });
}

/** Splits a tax-inclusive price (in paise) into its value before tax and the tax. */
export function splitGst(totalPaise: number, ratePercent: number) {
  const tax = totalPaise - totalPaise / (1 + ratePercent / 100);
  // Central and state GST must be equal, so round one half and double it.
  const halfTax = Math.round(tax / 2);
  return { taxable: totalPaise - halfTax * 2, halfTax, tax: halfTax * 2 };
}
