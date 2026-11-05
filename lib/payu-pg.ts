import { fulfillPaidOrder } from "@/lib/order-fulfillment";
import { prisma } from "@/lib/prisma";
import {
  buildPayuPaymentHash,
  formatPayuAmount,
  getPayuConfigError,
  isPayuConfigured,
  payuAuthHeader,
  payuCommandHash,
  payuInfoUrl,
  payuMerchantKey,
  payuPaymentUrl,
  type PayuPaymentFields,
} from "@/lib/payu";

export function isOnlinePaymentMethod(method: string): boolean {
  return method !== "COD";
}

export type PayuCheckoutPayload = {
  action: string;
  params: Record<string, string>;
};

export function buildPayuCheckout(params: {
  orderId: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productInfo?: string;
  returnUrl: string;
  udf1?: string;
  udf2?: string;
}): PayuCheckoutPayload {
  const configError = getPayuConfigError();
  if (configError) throw new Error(configError);

  const firstname = (params.customerName || "Customer").trim().slice(0, 60) || "Customer";
  const email = params.customerEmail.trim().slice(0, 80);
  const phone = params.customerPhone.replace(/\D/g, "").slice(-10) || "9999999999";
  const fields: PayuPaymentFields = {
    key: payuMerchantKey(),
    txnid: params.orderId,
    amount: formatPayuAmount(params.amount),
    productinfo: (params.productInfo || `WorthKart order ${params.orderId}`).slice(0, 100),
    firstname,
    email,
    phone,
    surl: params.returnUrl,
    furl: params.returnUrl,
    udf1: (params.udf1 || "").slice(0, 255),
    udf2: (params.udf2 || "").slice(0, 255),
  };

  const hash = buildPayuPaymentHash(fields);
  return {
    action: payuPaymentUrl(),
    params: {
      key: fields.key,
      txnid: fields.txnid,
      amount: fields.amount,
      productinfo: fields.productinfo,
      firstname: fields.firstname,
      email: fields.email,
      phone: fields.phone,
      surl: fields.surl,
      furl: fields.furl,
      hash,
      udf1: fields.udf1 || "",
      udf2: fields.udf2 || "",
    },
  };
}

export type PayuTxnStatus = "PAID" | "FAILED" | "PENDING";

export async function fetchPayuTransaction(txnid: string): Promise<{
  status: PayuTxnStatus;
  mihpayid?: string;
} | null> {
  if (!isPayuConfigured()) return null;

  const body = new URLSearchParams({
    key: payuMerchantKey(),
    command: "verify_payment",
    var1: txnid,
    hash: payuCommandHash("verify_payment", txnid),
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  const auth = payuAuthHeader();
  if (auth) headers.Authorization = auth;

  const res = await fetch(payuInfoUrl(), {
    method: "POST",
    headers,
    body,
    cache: "no-store",
  });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    transaction_details?: Record<
      string,
      { status?: string; mihpayid?: string; unmappedstatus?: string }
    >;
  };
  const txn = data.transaction_details?.[txnid];
  if (!txn) return { status: "PENDING" };

  const raw = (txn.status || txn.unmappedstatus || "").toLowerCase();
  if (raw === "success" || raw === "captured") {
    return { status: "PAID", mihpayid: txn.mihpayid };
  }
  if (raw === "failure" || raw === "failed" || raw === "auto_refund" || raw === "bounced") {
    return { status: "FAILED", mihpayid: txn.mihpayid };
  }
  return { status: "PENDING", mihpayid: txn.mihpayid };
}

export async function verifyAndFulfillPayuOrder(orderNumber: string, userId?: string) {
  const order = await prisma.order.findFirst({
    where: userId ? { orderNumber, userId } : { orderNumber },
  });
  if (!order) return null;

  if (order.paymentStatus === "PAID") {
    return { status: "PAID" as const, orderNumber: order.orderNumber, orderId: order.id };
  }

  const pg = await fetchPayuTransaction(order.orderNumber);
  if (!pg) {
    return { status: "PENDING" as const, orderNumber: order.orderNumber, orderId: order.id };
  }

  if (pg.status === "PAID") {
    await fulfillPaidOrder(order.id, pg.mihpayid);
    return { status: "PAID" as const, orderNumber: order.orderNumber, orderId: order.id };
  }

  if (pg.status === "FAILED") {
    await prisma.order.updateMany({
      where: { id: order.id, paymentStatus: "PENDING" },
      data: { paymentStatus: "FAILED", status: "CANCELLED" },
    });
    return { status: "FAILED" as const, orderNumber: order.orderNumber, orderId: order.id };
  }

  return { status: "PENDING" as const, orderNumber: order.orderNumber, orderId: order.id };
}

export type PayuRefundResult = {
  refund_id: string;
  refund_status?: string;
  status?: string;
  message?: string;
};

export async function createPayuOrderRefund(params: {
  orderId: string;
  mihpayid?: string | null;
  refundId: string;
  amount: number;
}): Promise<PayuRefundResult> {
  const configError = getPayuConfigError();
  if (configError) throw new Error(configError);

  const var1 = (params.mihpayid || params.orderId).trim();
  const amount = formatPayuAmount(params.amount);
  const body = new URLSearchParams({
    key: payuMerchantKey(),
    command: "cancel_refund_transaction",
    var1,
    var2: params.refundId,
    var3: amount,
    hash: payuCommandHash("cancel_refund_transaction", var1),
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  const auth = payuAuthHeader();
  if (auth) headers.Authorization = auth;

  const res = await fetch(payuInfoUrl(), {
    method: "POST",
    headers,
    body,
    cache: "no-store",
  });
  const data = (await res.json()) as {
    status?: number | string;
    msg?: string;
    request_id?: string;
    error_code?: number;
    message?: string;
  };

  if (!res.ok || String(data.status) === "0" || data.error_code) {
    throw new Error(data.msg || data.message || "PayU refund failed");
  }

  return {
    refund_id: String(data.request_id || params.refundId),
    refund_status: "PENDING",
    status: "PENDING",
    message: data.msg,
  };
}

