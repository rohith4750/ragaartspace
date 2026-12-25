import type { Prisma } from '@prisma/client';

interface StockLine {
  /** Null when the artwork has since been deleted. */
  artworkId: string | null;
  quantity: number;
}

function totalPerArtwork(lines: StockLine[]) {
  const totals = new Map<string, number>();
  for (const { artworkId, quantity } of lines) {
    if (artworkId) totals.set(artworkId, (totals.get(artworkId) ?? 0) + quantity);
  }
  // Always the same order, so two checkouts can never wait on each other forever.
  return [...totals]
    .map(([artworkId, quantity]) => ({ artworkId, quantity }))
    .sort((a, b) => (a.artworkId < b.artworkId ? -1 : 1));
}

/** Takes every line out of stock, or changes nothing and returns false if any is short. */
export async function takeStock(tx: Prisma.TransactionClient, lines: StockLine[]) {
  if (lines.some((line) => !line.artworkId)) return false;

  const taken: StockLine[] = [];
  for (const line of totalPerArtwork(lines)) {
    // Checking and subtracting in one step means the last piece can't be sold twice.
    const { count } = await tx.artwork.updateMany({
      where: { id: line.artworkId, stock: { gte: line.quantity } },
      data: { stock: { decrement: line.quantity } },
    });
    if (count === 0) {
      await giveBackStock(tx, taken);
      return false;
    }
    taken.push(line);
  }
  return true;
}

export async function giveBackStock(tx: Prisma.TransactionClient, lines: StockLine[]) {
  for (const { artworkId, quantity } of totalPerArtwork(lines)) {
    await tx.artwork.updateMany({
      where: { id: artworkId },
      data: { stock: { increment: quantity } },
    });
  }
}
