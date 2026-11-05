import { NextRequest, NextResponse } from "next/server";
import { applyPayuPostedPayment, payuBodyFromForm } from "@/lib/payu-callback";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let body: Record<string, string> = {};
    if (contentType.includes("application/json")) {
      const json = (await req.json()) as Record<string, string>;
      body = json;
    } else {
      body = payuBodyFromForm(await req.formData());
    }
    await applyPayuPostedPayment(body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[payu] webhook error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
