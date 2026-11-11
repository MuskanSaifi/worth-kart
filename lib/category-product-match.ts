import { buildBreadcrumb } from "@/lib/categories";
import { searchCategories, type CategorySearchRow, type CategorySearchResult } from "@/lib/category-search";

const STOP = new Set([
  "and",
  "the",
  "for",
  "with",
  "from",
  "pack",
  "combo",
  "offer",
  "sale",
  "free",
  "new",
  "original",
  "premium",
  "best",
  "size",
  "color",
  "colour",
  "piece",
  "pieces",
  "pcs",
  "ml",
  "gms",
  "kg",
  "ltr",
  "inch",
  "india",
  "unisex",
]);

const GENERIC = new Set([
  "cotton",
  "silk",
  "polyester",
  "wool",
  "leather",
  "plastic",
  "metal",
  "wood",
  "designer",
  "casual",
  "formal",
  "party",
  "daily",
  "home",
  "office",
  "kids",
  "baby",
  "adult",
  "black",
  "white",
  "red",
  "blue",
  "green",
  "pink",
  "gold",
  "silver",
]);

/** Product-word → category words sellers often type instead of the leaf name. */
const SYNONYMS: Record<string, string[]> = {
  airdopes: ["earbuds", "earphone", "tws"],
  airpods: ["earbuds", "earphone", "tws"],
  earbuds: ["earphone", "tws", "airdopes"],
  earphone: ["earbuds", "tws"],
  iphone: ["smartphone", "mobile", "phone"],
  redmi: ["smartphone", "mobile", "phone"],
  realme: ["smartphone", "mobile"],
  smartphone: ["mobile", "phone", "iphone"],
  mobile: ["smartphone", "phone"],
  sari: ["saree"],
  saree: ["sari"],
  kurti: ["kurta"],
  kurta: ["kurti"],
  lehenga: ["choli", "ethnic"],
  tshirt: ["shirt", "tee"],
  tee: ["tshirt", "shirt"],
  jeans: ["denim", "trouser"],
  fridge: ["refrigerator"],
  refrigerator: ["fridge"],
  television: ["tv"],
  tv: ["television"],
  ac: ["conditioner"],
  conditioner: ["ac"],
  lipstick: ["lip"],
  kajal: ["eyeliner", "kohl"],
  perfume: ["fragrance", "cologne", "attar"],
  backpack: ["bag"],
  suitcase: ["luggage", "trolley"],
  trolley: ["luggage", "suitcase"],
  dumbbell: ["gym"],
  whey: ["protein"],
  diaper: ["nappy"],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP.has(t) && !/^\d+$/.test(t));
}

function expand(token: string): string[] {
  const extra = SYNONYMS[token] || SYNONYMS[token.replace(/s$/, "")] || [];
  return [token, ...extra];
}

function related(a: string, b: string): boolean {
  if (a === b) return true;
  if (a + "s" === b || b + "s" === a) return true;
  if (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  return false;
}

export type CategoryMatchResult = {
  ok: boolean;
  score: number;
  error?: string;
  suggestions: CategorySearchResult[];
};

export function matchProductToCategory(opts: {
  productName: string;
  description?: string;
  brand?: string;
  tags?: string;
  categoryId: string;
  categoryName: string;
  categoryKeywords: string | null;
  all: CategorySearchRow[];
}): CategoryMatchResult {
  const map = new Map(opts.all.map((c) => [c.id, c]));
  const breadcrumb = buildBreadcrumb(map, opts.categoryId);
  const breadcrumbText = breadcrumb.join(" > ");

  const productTokens = tokenize(
    `${opts.productName} ${opts.brand || ""} ${opts.description || ""} ${opts.tags || ""}`
  );
  const nameTokens = tokenize(`${opts.productName} ${opts.brand || ""}`);
  const expandedProduct = new Set(productTokens.flatMap(expand));
  const expandedName = new Set(nameTokens.flatMap(expand));

  const nameCat = tokenize(opts.categoryName);
  const keywordCat = tokenize(opts.categoryKeywords || "").filter((t) => !GENERIC.has(t));
  const crumbCat = tokenize(breadcrumb.join(" ")).filter((t) => !GENERIC.has(t));

  let score = 0;
  for (const catToken of nameCat) {
    for (const p of expandedName) {
      if (related(p, catToken) || related(p, expand(catToken)[0])) score += 12;
    }
    for (const p of expandedProduct) {
      if (related(p, catToken)) score += 6;
    }
  }
  for (const catToken of keywordCat) {
    for (const p of expandedName) {
      if (related(p, catToken)) score += 8;
    }
  }
  for (const catToken of crumbCat) {
    for (const p of expandedName) {
      if (related(p, catToken)) score += 2;
    }
  }

  const suggestions = searchCategories(opts.all, opts.productName, 8).filter((s) => s.isLeaf);
  if (suggestions.some((s) => s.id === opts.categoryId)) {
    score += 10;
  }

  const ok = score >= 8;
  if (ok) {
    return { ok: true, score, suggestions };
  }

  return {
    ok: false,
    score,
    error: `This product does not match "${breadcrumbText}". Search and pick the correct subcategory, or request a new category from Admin.`,
    suggestions: suggestions.filter((s) => s.id !== opts.categoryId).slice(0, 5),
  };
}
