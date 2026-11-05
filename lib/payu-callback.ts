import { fulfillPaidOrder } from "@/lib/order-fulfillment";
import { prisma } from "@/lib/prisma";
import { isValidPayuReverseHash } from "@/lib/payu";

export function payuBodyFromForm(form: FormData): Record<string, string> {
  const body: Record<string, string> = {};
  form.forEach((value, key) => {
    if (typeof value === "string") body[key] = value;
  });
  return body;
}

export async function applyPayuPostedPayment(body: Record<string, string>) {
  const txnid = (body.txnid || "").trim();
  if (!txnid) return { ok: false as const, reason: "missing_txnid" };

  if (!isValidPayuReverseHash(body)) {
    console.error("[payu] reverse hash mismatch", txnid);
    return { ok: false as const, reason: "bad_hash", txnid };
  }

  const order = await prisma.order.findFirst({ where: { orderNumber: txnid } });
  if (!order) return { ok: false as const, reason: "order_not_found", txnid };

  const status = (body.status || "").toLowerCase();
  const mihpayid = body.mihpayid || body.payuMoneyId || "";

  if (status === "success") {
    if (order.paymentStatus !== "PAID") {
      await fulfillPaidOrder(order.id, mihpayid || undefined);
    }
    return { ok: true as const, txnid, paid: true, appReturn: body.udf1 || "" };
  }

  if (order.paymentStatus === "PENDING") {
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: "FAILED", status: "CANCELLED" },
    });
  }

  return { ok: true as const, txnid, paid: false, appReturn: body.udf1 || "" };
}
