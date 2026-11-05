import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCustomerEmailForPayment } from "@/lib/user-email";
import { getAppBaseUrl } from "@/lib/app-url";
import { buildPayuCheckout } from "@/lib/payu-pg";
import { PayuAutoSubmitForm } from "@/components/payments/PayuAutoSubmitForm";

type PageProps = {
  searchParams: Promise<{ order_id?: string; app_return?: string }>;
};

export default async function AppPayPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const orderNumber = (sp.order_id || "").trim();
  const appReturn = (sp.app_return || "").trim();

  if (!orderNumber) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 text-center">
        <p className="text-sm text-muted">Payment session missing</p>
      </div>
    );
  }

  const order = await prisma.order.findFirst({
    where: { orderNumber },
    include: { user: true, address: true },
  });

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 text-center">
        <p className="text-sm text-muted">Order not found</p>
      </div>
    );
  }

  if (order.paymentStatus === "PAID") {
    const q = new URLSearchParams({ order_id: order.orderNumber });
    if (appReturn) q.set("app_return", appReturn);
    redirect(`/app-pay/return?${q.toString()}`);
  }

  const origin = getAppBaseUrl() || "https://worthkart.in";
  const callback = new URL(`${origin}/api/payments/payu/callback`);
  callback.searchParams.set("next", "app");

  const checkout = buildPayuCheckout({
    orderId: order.orderNumber,
    amount: order.total,
    customerName: order.address.name || order.user.name || "Customer",
    customerEmail: getCustomerEmailForPayment(order.user),
    customerPhone: order.address.phone || order.user.phone || "9999999999",
    productInfo: `WorthKart app order ${order.orderNumber}`,
    returnUrl: callback.toString(),
    udf1: appReturn,
    udf2: "app",
  });

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <h1 className="text-2xl font-bold mb-3 text-center">PayU Payment</h1>
        <PayuAutoSubmitForm action={checkout.action} params={checkout.params} />
      </div>
    </div>
  );
}
