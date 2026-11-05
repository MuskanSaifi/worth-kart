import { NextRequest, NextResponse } from "next/server";
import { requireAppUser } from "@/lib/app-auth";
import { verifyAndFulfillPayuOrder } from "@/lib/payu-pg";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAppUser(req);
    const orderNumber = req.nextUrl.searchParams.get("order_id");
    if (!orderNumber) {
      return NextResponse.json({ error: "order_id is required" }, { status: 400 });
    }

    const result = await verifyAndFulfillPayuOrder(orderNumber, user.id);
    if (!result) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Could not verify payment status" }, { status: 500 });
  }
}
