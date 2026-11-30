import { prisma } from "@/lib/prisma";

export class CheckoutError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = "CheckoutError";
  }
}

export type CheckoutLine = { productId: string; quantity: number };

/** Shared buyer checkout rules for website + app. */
export async function assertCheckoutLines(lines: CheckoutLine[]) {
  const productIds = [...new Set(lines.map((l) => l.productId).filter(Boolean))];
  if (productIds.length === 0) {
    throw new CheckoutError("Cart is empty");
  }

  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { seller: { select: { status: true } } },
  });

  if (products.length !== productIds.length) {
    throw new CheckoutError("Some products are unavailable");
  }

  const byId = new Map(products.map((p) => [p.id, p]));
  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product) throw new CheckoutError("Some products are unavailable");
    if (!product.isActive || product.qcStatus !== "QC_PASS" || product.seller.status !== "APPROVED") {
      throw new CheckoutError(`${product.name} is no longer available`);
    }
    if (product.stock < line.quantity) {
      throw new CheckoutError(
        `${product.name} has only ${product.stock} item(s) left`
      );
    }
  }

  return products;
}
