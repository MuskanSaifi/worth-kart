/**
 * Bank account & IFSC verification for Indian sellers.
 * - IFSC lookup: Razorpay public API (free, real-time)
 * - Optional penny-drop: BANK_VERIFY_API_URL + BANK_VERIFY_API_KEY
 */

const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export interface IfscLookupResult {
  ifsc: string;
  bank: string;
  branch: string;
  city: string;
  state: string;
  address: string;
  neft: boolean;
  imps: boolean;
  upi: boolean;
}

export interface BankVerifyResult {
  verified: boolean;
  accountStatus?: string;
  accountHolderName?: string;
  bankName?: string;
  branch?: string;
  nameMatchScore?: number;
  error?: string;
  source: "api" | "ifsc_only";
}

export function validateIfscFormat(ifsc: string): boolean {
  return IFSC_REGEX.test(ifsc.trim().toUpperCase());
}

/** Real IFSC lookup via Razorpay (no API key required) */
export async function lookupIfsc(ifsc: string): Promise<IfscLookupResult | null> {
  const code = ifsc.trim().toUpperCase();
  if (!validateIfscFormat(code)) return null;

  try {
    const res = await fetch(`https://ifsc.razorpay.com/${code}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    if (data === "Not Found" || !data.BANK) return null;

    return {
      ifsc: data.IFSC || code,
      bank: data.BANK,
      branch: data.BRANCH,
      city: data.CITY,
      state: data.STATE,
      address: data.ADDRESS || "",
      neft: !!data.NEFT,
      imps: !!data.IMPS,
      upi: !!data.UPI,
    };
  } catch {
    return null;
  }
}

export function isBankVerifyConfigured(): boolean {
  return !!(process.env.BANK_VERIFY_API_URL && process.env.BANK_VERIFY_API_KEY);
}

async function verifyViaGenericApi(params: {
  bankAccount: string;
  ifsc: string;
  name?: string;
  phone?: string;
}): Promise<BankVerifyResult> {
  const apiUrl = process.env.BANK_VERIFY_API_URL;
  const apiKey = process.env.BANK_VERIFY_API_KEY;
  if (!apiUrl || !apiKey) {
    return { verified: false, error: "Bank verify API not configured", source: "api" };
  }

  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      bank_account: params.bankAccount,
      ifsc: params.ifsc,
      name: params.name,
      phone: params.phone,
    }),
    cache: "no-store",
  });

  const data = await res.json();
  const verified =
    data.verified === true ||
    data.account_status === "VALID" ||
    data.status === "VALID" ||
    data.success === true;

  return {
    verified,
    accountHolderName: data.name_at_bank || data.account_holder_name || data.beneficiary_name,
    bankName: data.bank_name,
    error: verified ? undefined : data.message || data.error || "Verification failed",
    source: "api",
  };
}

/**
 * Verify bank account. Uses BANK_VERIFY_API if set; otherwise IFSC + account format.
 */
export async function verifyBankAccount(params: {
  bankAccount: string;
  ifsc: string;
  accountHolderName?: string;
  phone?: string;
}): Promise<BankVerifyResult> {
  const ifsc = params.ifsc.trim().toUpperCase();
  const bankAccount = params.bankAccount.trim();

  if (!validateIfscFormat(ifsc)) {
    return { verified: false, error: "Invalid IFSC format", source: "ifsc_only" };
  }

  const ifscData = await lookupIfsc(ifsc);
  if (!ifscData) {
    return { verified: false, error: "IFSC code not found — check branch code", source: "ifsc_only" };
  }

  if (!ifscData.imps && !ifscData.neft) {
    return {
      verified: false,
      error: "This branch does not support IMPS/NEFT verification",
      source: "ifsc_only",
    };
  }

  if (!/^\d{9,18}$/.test(bankAccount)) {
    return {
      verified: false,
      error: "Enter a valid 9–18 digit account number",
      bankName: ifscData.bank,
      branch: ifscData.branch,
      source: "ifsc_only",
    };
  }

  if (process.env.BANK_VERIFY_API_URL && process.env.BANK_VERIFY_API_KEY) {
    const result = await verifyViaGenericApi({
      bankAccount,
      ifsc,
      name: params.accountHolderName,
      phone: params.phone,
    });
    if (!result.bankName) result.bankName = ifscData.bank;
    return result;
  }

  return {
    verified: true,
    accountHolderName: params.accountHolderName,
    bankName: ifscData.bank,
    branch: ifscData.branch,
    source: "ifsc_only",
  };
}

/** Fuzzy name match (0–100) for holder name vs business name */
export function nameMatchScore(a: string, b: string): number {
  const norm = (s: string) =>
    s
      .toUpperCase()
      .replace(/[^A-Z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return 0;
  if (x === y) return 100;
  if (x.includes(y) || y.includes(x)) return 85;

  const xWords = new Set(x.split(" "));
  const yWords = y.split(" ").filter((w) => xWords.has(w));
  if (yWords.length === 0) return 0;
  return Math.round((yWords.length / Math.max(x.split(" ").length, y.split(" ").length)) * 100);
}
