import crypto from "crypto";
import { getAppBaseUrl, isLocalHostUrl } from "@/lib/app-url";

export type PayuMode = "test" | "live";

/**
 * Localhost / LAN → PayU TEST. Public HTTPS (worthkart.in) → LIVE.
 * PAYU_ENV=test|live still forces a mode if set (localhost always stays test).
 */
export function payuMode(): PayuMode {
  const forced = process.env.PAYU_ENV?.toLowerCase();
  if (forced === "test" || forced === "sandbox") return "test";
  if (forced === "live" || forced === "production") {
    if (isLocalHostUrl(getAppBaseUrl())) return "test";
    return "live";
  }
  return isLocalHostUrl(getAppBaseUrl()) ? "test" : "live";
}

function payuKeys() {
  const live = payuMode() === "live";
  const key =
    (
      live
        ? process.env.PAYU_MERCHANT_KEY_LIVE || process.env.PAYU_MERCHANT_KEY
        : process.env.PAYU_MERCHANT_KEY_TEST || process.env.PAYU_MERCHANT_KEY
    )?.trim() || "";
  const salt =
    (
      live
        ? process.env.PAYU_MERCHANT_SALT_LIVE || process.env.PAYU_MERCHANT_SALT
        : process.env.PAYU_MERCHANT_SALT_TEST || process.env.PAYU_MERCHANT_SALT
    )?.trim() || "";
  const authHeader =
    (
      live
        ? process.env.PAYU_AUTH_HEADER_LIVE || process.env.PAYU_AUTH_HEADER
        : process.env.PAYU_AUTH_HEADER_TEST || process.env.PAYU_AUTH_HEADER
    )?.trim() || "";
  return { key, salt, authHeader };
}

export function isPayuConfigured(): boolean {
  const { key, salt } = payuKeys();
  return !!(key && salt);
}

export function getPayuConfigError(): string | null {
  if (isPayuConfigured()) return null;
  return payuMode() === "live"
    ? "PayU live keys missing. Set PAYU_MERCHANT_KEY_LIVE and PAYU_MERCHANT_SALT_LIVE."
    : "PayU test keys missing. Set PAYU_MERCHANT_KEY_TEST and PAYU_MERCHANT_SALT_TEST.";
}

export function payuMerchantKey(): string {
  return payuKeys().key;
}

export function payuMerchantSalt(): string {
  return payuKeys().salt;
}

export function payuAuthHeader(): string {
  return payuKeys().authHeader;
}

export function payuPaymentUrl(): string {
  return payuMode() === "live"
    ? "https://secure.payu.in/_payment"
    : "https://test.payu.in/_payment";
}

export function payuInfoUrl(): string {
  return payuMode() === "live"
    ? "https://info.payu.in/merchant/postservice.php?form=2"
    : "https://test.payu.in/merchant/postservice.php?form=2";
}

export function sha512Hex(value: string): string {
  return crypto.createHash("sha512").update(value).digest("hex");
}

export function formatPayuAmount(amount: number): string {
  return (Math.round(amount * 100) / 100).toFixed(2);
}

export type PayuPaymentFields = {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone: string;
  surl: string;
  furl: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
};

export function buildPayuPaymentHash(fields: PayuPaymentFields): string {
  const salt = payuMerchantSalt();
  const seq = [
    fields.key,
    fields.txnid,
    fields.amount,
    fields.productinfo,
    fields.firstname,
    fields.email,
    fields.udf1 || "",
    fields.udf2 || "",
    fields.udf3 || "",
    fields.udf4 || "",
    fields.udf5 || "",
    "",
    "",
    "",
    "",
    "",
    salt,
  ].join("|");
  return sha512Hex(seq);
}

/** PayU reverse hash on surl/furl/webhook. */
export function isValidPayuReverseHash(body: Record<string, string>): boolean {
  const posted = (body.hash || "").toLowerCase();
  if (!posted) return false;
  const key = payuMerchantKey();
  const salt = payuMerchantSalt();
  const status = body.status || "";
  const base = [
    salt,
    status,
    "",
    "",
    "",
    "",
    "",
    body.udf5 || "",
    body.udf4 || "",
    body.udf3 || "",
    body.udf2 || "",
    body.udf1 || "",
    body.email || "",
    body.firstname || "",
    body.productinfo || "",
    body.amount || "",
    body.txnid || "",
    key,
  ].join("|");
  const withCharges = body.additionalCharges
    ? `${body.additionalCharges}|${base}`
    : base;
  return sha512Hex(withCharges).toLowerCase() === posted;
}

export function payuCommandHash(command: string, var1: string): string {
  return sha512Hex(`${payuMerchantKey()}|${command}|${var1}|${payuMerchantSalt()}`);
}
