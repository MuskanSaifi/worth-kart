import { NextRequest, NextResponse } from "next/server";
import { getAppBaseUrl, getRequestPublicOrigin } from "@/lib/app-url";
import { applyPayuPostedPayment, payuBodyFromForm } from "@/lib/payu-callback";

function redirectAfterPayu(
  req: NextRequest,
  opts: { txnid: string; appReturn?: string; next?: string | null }
) {
  const origin = getRequestPublicOrigin(req) || getAppBaseUrl() || "https://worthkart.in";
  const orderId = encodeURIComponent(opts.txnid);

  if (opts.next === "app") {
    const url = new URL(`${origin}/app-pay/return`);
    url.searchParams.set("order_id", opts.txnid);
    if (opts.appReturn) url.searchParams.set("app_return", opts.appReturn);
    return NextResponse.redirect(url.toString(), 303);
  }

  return NextResponse.redirect(`${origin}/checkout/return?order_id=${orderId}`, 303);
}

async function handle(req: NextRequest) {
  let body: Record<string, string> = {};
  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
    body = payuBodyFromForm(await req.formData());
  } else if (contentType.includes("application/json")) {
    body = (await req.json()) as Record<string, string>;
  } else {
    req.nextUrl.searchParams.forEach((value, key) => {
      body[key] = value;
    });
  }

  const result = await applyPayuPostedPayment(body);
  const txnid = result.txnid || body.txnid || "";
  return redirectAfterPayu(req, {
    txnid,
    appReturn: "appReturn" in result ? result.appReturn : body.udf1,
    next: req.nextUrl.searchParams.get("next") || body.udf2 || undefined,
  });
}

export async function POST(req: NextRequest) {
  try {
    return await handle(req);
  } catch (error) {
    console.error("[payu] callback failed:", error);
    const origin = getAppBaseUrl() || "https://worthkart.in";
    return NextResponse.redirect(`${origin}/checkout/return`, 303);
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}
