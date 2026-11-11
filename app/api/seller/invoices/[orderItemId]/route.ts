import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerProfile } from "@/lib/seller";
import { buildOrderInvoicePdf } from "@/lib/invoice-pdf";
import { ensureTaxInvoicesForOrder } from "@/lib/tax-invoice";

function canSellerPrintInvoice(order: {
  status: string;
  paymentMethod: string;
  paymentStatus: string;
}) {
  if (order.status === "CANCELLED" || order.status === "RETURNED" || order.status === "PENDING") {
    return false;
  }
  if (order.paymentMethod !== "COD" && order.paymentStatus !== "PAID") {
    return false;
  }
  return ["CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(order.status);
}

/** Seller prints this and puts it INSIDE the parcel (label goes on the outside). */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orderItemId: string }> }
) {
  try {
    const { seller } = await getSellerProfile(req);
    const { orderItemId } = await params;

    const item = await prisma.orderItem.findFirst({
      where: { id: orderItemId, sellerId: seller.id },
      include: {
        order: {
          select: {
            id: true,
            status: true,
            paymentMethod: true,
            paymentStatus: true,
            orderNumber: true,
          },
        },
      },
    });
    if (!item) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (!canSellerPrintInvoice(item.order)) {
      return NextResponse.json(
        { error: "Invoice is available after the order is confirmed" },
        { status: 400 }
      );
    }

    await ensureTaxInvoicesForOrder(item.orderId);
    const invoice = await buildOrderInvoicePdf(item.orderId, undefined, seller.id);
    if (!invoice) {
      return NextResponse.json({ error: "Invoice could not be generated" }, { status: 400 });
    }

    return new NextResponse(new Uint8Array(invoice.bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="WorthKart-Invoice-${item.order.orderNumber}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: msg }, { status: msg === "Unauthorized" ? 401 : 500 });
  }
}
