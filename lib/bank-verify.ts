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

const NAME_NOISE = new Set([
  "PVT",
  "LTD",
  "LIMITED",
  "PRIVATE",
  "LLP",
  "OPC",
  "LLC",
  "THE",
  "AND",
  "OF",
  "MR",
  "MRS",
  "MS",
  "SMT",
  "SHRI",
  "SHREE",
]);

function nameTokens(s: string): string[] {
  return s
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !NAME_NOISE.has(w));
}

/** Fuzzy name match (0–100) — person or business names, ignoring Mr/Pvt Ltd. */
export function nameMatchScore(a: string, b: string): number {
  const x = nameTokens(a);
  const y = nameTokens(b);
  if (!x.length || !y.length) return 0;
  const xs = x.join(" ");
  const ys = y.join(" ");
  if (xs === ys) return 100;
  if (xs.includes(ys) || ys.includes(xs)) return 90;

  const xSet = new Set(x);
  const overlap = y.filter((w) => xSet.has(w)).length;
  if (overlap === 0) return 0;
  return Math.round((overlap / Math.max(x.length, y.length)) * 100);
}

/** Highest score of bank holder name vs any known seller identity. */
export function bestNameMatchScore(holderAtBank: string, candidates: Array<string | null | undefined>): number {
  return candidates.reduce((best, name) => {
    if (!name?.trim()) return best;
    return Math.max(best, nameMatchScore(holderAtBank, name));
  }, 0);
}
