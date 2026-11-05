import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { verifyAndFulfillPayuOrder } from "@/lib/payu-pg";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    const orderNumber = req.nextUrl.searchParams.get("order_id");
    if (!orderNumber) {
      return NextResponse.json({ error: "order_id is required" }, { status: 400 });
    }

    const result = await verifyAndFulfillPayuOrder(orderNumber, session.user.id);
    if (!result) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[payu] verify failed:", error);
    return NextResponse.json({ error: "Could not verify payment status" }, { status: 500 });
  }
}
