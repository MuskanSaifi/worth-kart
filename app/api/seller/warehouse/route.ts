import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSellerProfile } from "@/lib/seller";

export async function PATCH(req: NextRequest) {
  try {
    const { seller } = await getSellerProfile(req);
    const body = (await req.json()) as {
      pickupAddress?: string;
      city?: string;
      state?: string;
      pincode?: string;
    };

    const pickupAddress = (body.pickupAddress || "").trim();
    const city = (body.city || "").trim();
    const state = (body.state || "").trim();
    const pincode = (body.pincode || "").replace(/\D/g, "").slice(0, 6);

    if (pickupAddress.length < 10) {
      return NextResponse.json(
        { error: "Enter a full warehouse address with shop / house number" },
        { status: 400 }
      );
    }
    if (!city || !state || pincode.length !== 6) {
      return NextResponse.json(
        { error: "City, state and 6-digit pincode are required" },
        { status: 400 }
      );
    }

    const updated = await prisma.sellerProfile.update({
      where: { id: seller.id },
      data: {
        pickupAddress,
        city,
        state,
        pincode,
        shiprocketPickupCode: null,
      },
    });

    return NextResponse.json({
      success: true,
      pickupAddress: updated.pickupAddress,
      city: updated.city,
      state: updated.state,
      pincode: updated.pincode,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed";
    const status = msg === "Forbidden" || msg === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
