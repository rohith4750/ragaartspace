// Prices are stored in rupees. Sums are done in paise (whole numbers) so they
// never pick up rounding errors, and because Razorpay expects paise.

export function toPaise(rupees: number) {
  return Math.round(rupees * 100);
}

export function toRupees(paise: number) {
  return paise / 100;
}

export function formatRupees(rupees: number) {
  // ₹1,000 but ₹1,249.50, never ₹1,249.5.
  return `₹${rupees.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

/** Total in rupees for a list of order or bag lines. */
export function sumLines(lines: { unitPrice: number; quantity: number }[]) {
  return toRupees(lines.reduce((sum, line) => sum + toPaise(line.unitPrice) * line.quantity, 0));
}
