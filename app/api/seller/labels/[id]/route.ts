import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerProfile } from "@/lib/seller";
import { buildShippingLabelPdf } from "@/lib/shipping-label-pdf";
import { fetchShiprocketLabelUrl } from "@/lib/shiprocket";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { seller } = await getSellerProfile(req);
    const { id } = await params;

    const item = await prisma.orderItem.findFirst({
      where: { id, sellerId: seller.id },
      include: {
        order: { include: { address: true } },
        product: { select: { name: true } },
      },
    });

    if (!item) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (!item.awbCode) {
      return NextResponse.json(
        { error: "AWB not generated yet. Mark order as Packed first." },
        { status: 400 }
      );
    }

    if (item.labelUrl && item.labelUrl.startsWith("http") && !item.labelUrl.includes("/api/seller/labels/")) {
      return NextResponse.redirect(item.labelUrl);
    }

    const liveLabel = item.shiprocketShipmentId
      ? await fetchShiprocketLabelUrl(item.shiprocketShipmentId)
      : null;
    if (liveLabel) {
      return NextResponse.redirect(liveLabel);
    }

    const addr = item.order.address;
    const label = await buildShippingLabelPdf({
      awbCode: item.awbCode,
      courierName: item.courierName || "Courier",
      orderNumber: item.order.orderNumber,
      paymentMethod: item.order.paymentMethod,
      paymentStatus: item.order.paymentStatus,
      productName: item.product.name,
      quantity: item.quantity,
      shipTo: {
        name: addr.name,
        phone: addr.phone,
        line1: addr.line1,
        line2: addr.line2,
        city: addr.city,
        state: addr.state,
        pincode: addr.pincode,
      },
      shipFrom: {
        name: seller.businessName,
        address: seller.pickupAddress,
        city: seller.city,
        state: seller.state,
        pincode: seller.pincode,
        phone: seller.user.phone,
      },
      mock: !!item.shiprocketShipmentId?.startsWith("MOCK-"),
    });

    return new NextResponse(new Uint8Array(label.bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${label.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to generate label";
    console.error("[seller/labels]", e);
    const status = msg === "Unauthorized" || msg === "Forbidden" ? 401 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
