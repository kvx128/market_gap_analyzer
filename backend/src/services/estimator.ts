/**
 * estimator.ts — Production-grade TAM engine (4-layer model)
 * 1. Category-specific BSR curves (not generic rank table)
 * 2. Category-specific review multipliers (not fixed 2% rate)
 * 3. Review-velocity anchor (recent reviews = leading indicator)
 * 4. Demographic bottom-up triangulation guardrail
 */

// ── Types ────────────────────────────────────────────────────────────────────

export interface ProductEstimate {
  rank: number; title: string; price: number; rating: number; reviews: number;
  unitsPerDay: number; monthlyRevenue: number; annualRevenue: number;
  revenueShare: number; modelUsed: string; confidence: "high"|"medium"|"low";
}

export interface RegionInfo {
  region: string; currency: string; symbol: string; flag: string;
  onlinePct: number; amazonOfOnline: number;
}

export interface DemographicGuardrail {
  demographicTamAnnualLow: number; demographicTamAnnualMid: number;
  demographicTamAnnualHigh: number; demographicTamMonthlyMid: number;
  zipfVsDemographicRatio: number;
  guardrailStatus: "within_bounds"|"conservative"|"exceeds_ceiling";
  guardrailNote: string;
}

export interface MarketSummary {
  region: RegionInfo; category: string; detectionSource: string;
  channelNotes: string; amazonSharePct: number; scaleFactor: number;
  products: ProductEstimate[];
  top10MonthlyRevenue: number; top10AnnualRevenue: number;
  avgProductRevenueMonthly: number; topProductRevenue: number;
  topProductTitle: string; totalProductsAnalyzed: number;
  hasVelocityData: boolean; velocityProductCount: number;
  categoryReviewMultiplier: { low:number; mid:number; high:number; label:string };
  categoryBsrAnchor: { rank1:number; decay:number };
  algebraicTamMonthly: number; algebraicTamAnnual: number;
  algebraicTotalMarketMonthly: number; algebraicTotalMarketAnnual: number;
  algebraicMultiplier: number; algebraicBeta: number;
  algebraicK: number; algebraicMaxRank: number;
  estimatedAmazonMonthly: number; estimatedAmazonAnnual: number;
  totalMarketMonthly: number; totalMarketAnnual: number;
  totalMarketMonthlyLow: number; totalMarketMonthlyHigh: number;
  demographic: DemographicGuardrail;
  currencySymbol: string; currency: string;
}

// ── Region Detection ──────────────────────────────────────────────────────────

const DOMAIN_REGION_LIST: Array<[string, RegionInfo]> = [
  ["amazon.com.br",{region:"brazil",   currency:"BRL",symbol:"R$",  flag:"🇧🇷",onlinePct:0.14,amazonOfOnline:0.40}],
  ["amazon.com.au",{region:"australia",currency:"AUD",symbol:"A$",  flag:"🇦🇺",onlinePct:0.18,amazonOfOnline:0.45}],
  ["amazon.com.mx",{region:"mexico",   currency:"MXN",symbol:"MX$", flag:"🇲🇽",onlinePct:0.12,amazonOfOnline:0.35}],
  ["amazon.co.uk", {region:"uk",       currency:"GBP",symbol:"£",   flag:"🇬🇧",onlinePct:0.30,amazonOfOnline:0.55}],
  ["amazon.in",    {region:"india",    currency:"INR",symbol:"₹",   flag:"🇮🇳",onlinePct:0.12,amazonOfOnline:0.30}],
  ["amazon.de",    {region:"germany",  currency:"EUR",symbol:"€",   flag:"🇩🇪",onlinePct:0.22,amazonOfOnline:0.50}],
  ["amazon.fr",    {region:"france",   currency:"EUR",symbol:"€",   flag:"🇫🇷",onlinePct:0.16,amazonOfOnline:0.25}],
  ["amazon.ae",    {region:"uae",      currency:"AED",symbol:"AED ",flag:"🇦🇪",onlinePct:0.10,amazonOfOnline:0.50}],
  ["amazon.sg",    {region:"singapore",currency:"SGD",symbol:"S$",  flag:"🇸🇬",onlinePct:0.12,amazonOfOnline:0.40}],
  ["amazon.ca",    {region:"canada",   currency:"CAD",symbol:"CA$", flag:"🇨🇦",onlinePct:0.22,amazonOfOnline:0.50}],
  ["amazon.com",   {region:"usa",      currency:"USD",symbol:"$",   flag:"🇺🇸",onlinePct:0.22,amazonOfOnline:0.45}],
];
const FALLBACK_REGION: RegionInfo = {region:"india",currency:"INR",symbol:"₹",flag:"🇮🇳",onlinePct:0.12,amazonOfOnline:0.30};
export function detectRegion(url:string): RegionInfo {
  for (const [d,r] of DOMAIN_REGION_LIST) if (url.includes(d)) return r;
  return FALLBACK_REGION;
}

// ── Channel Mix ───────────────────────────────────────────────────────────────

interface ChannelMixEntry { amazonShare:number; low:number; high:number; offlineShare:number; notes:string; }
const CHANNEL_MIX: Record<string,ChannelMixEntry> = {
  shoes:      {amazonShare:0.18,low:0.12,high:0.25,offlineShare:0.62,notes:"Flipkart/Myntra heavy; Amazon share smaller."},
  fashion:    {amazonShare:0.18,low:0.12,high:0.25,offlineShare:0.70,notes:"Flipkart/Myntra dominant; Amazon strong for basics."},
  electronics:{amazonShare:0.25,low:0.20,high:0.30,offlineShare:0.50,notes:"Strong online across brands. Croma/Reliance offline."},
  smartphones:{amazonShare:0.15,low:0.10,high:0.20,offlineShare:0.60,notes:"Flipkart dominant; heavy offline through retail chains."},
  laptops:    {amazonShare:0.25,low:0.20,high:0.30,offlineShare:0.40,notes:"Higher online penetration than other electronics."},
  beauty:     {amazonShare:0.40,low:0.30,high:0.50,offlineShare:0.55,notes:"Amazon strong for discovery; Nykaa competes online."},
  books:      {amazonShare:0.65,low:0.50,high:0.80,offlineShare:0.30,notes:"Amazon dominant; physical bookstores shrinking."},
  grocery:    {amazonShare:0.05,low:0.03,high:0.08,offlineShare:0.90,notes:"Massive offline category; Blinkit/Zepto dominant online."},
  home:       {amazonShare:0.32,low:0.25,high:0.40,offlineShare:0.55,notes:"Balanced; local furniture/home stores relevant."},
  toys:       {amazonShare:0.32,low:0.25,high:0.40,offlineShare:0.50,notes:"Amazon + Flipkart together strong."},
  sports:     {amazonShare:0.25,low:0.20,high:0.30,offlineShare:0.55,notes:"Growing online segment; Decathlon competes offline."},
  health:     {amazonShare:0.30,low:0.22,high:0.40,offlineShare:0.60,notes:"Pharmacy chains offline; 1mg/Netmeds online."},
  automotive: {amazonShare:0.20,low:0.15,high:0.28,offlineShare:0.65,notes:"Offline service centers dominant; online for accessories."},
  default:    {amazonShare:0.25,low:0.18,high:0.35,offlineShare:0.55,notes:"Default channel mix estimate."},
};

const URL_CATEGORY_KEYWORDS: Array<[string,string]> = [
  ["shoes","shoes"],["footwear","shoes"],["sandals","shoes"],
  ["smartphone","smartphones"],["mobile","smartphones"],["cell-phone","smartphones"],
  ["laptop","laptops"],["computer","laptops"],["electronics","electronics"],
  ["beauty","beauty"],["personal-care","beauty"],
  ["health","health"],["grocery","grocery"],["food","grocery"],
  ["books","books"],["kindle","books"],
  ["home","home"],["kitchen","home"],["furniture","home"],
  ["fashion","fashion"],["clothing","fashion"],["apparel","fashion"],
  ["toys","toys"],["games","toys"],["sports","sports"],["outdoor","sports"],
  ["automotive","automotive"],["car","automotive"],
];
export function detectCategory(url:string, titles:string[]=[]): {category:string; source:string} {
  const u = url.toLowerCase();
  for (const [k,c] of URL_CATEGORY_KEYWORDS) if (u.includes(k)) return {category:c,source:"url"};
  const t = titles.join(" ").toLowerCase();
  for (const [k,c] of URL_CATEGORY_KEYWORDS) if (t.includes(k)) return {category:c,source:"title"};
  return {category:"default",source:"default"};
}

// ── Category-Specific BSR Curves (replaces fixed rank table) ──────────────────
// Rank 1 daily unit anchors differ significantly by category depth.
// Electronics is a deep category (2000/day at #1); Musical instruments ~50/day.

const CATEGORY_BSR_ANCHORS: Record<string,{rank1:number; decay:number}> = {
  grocery:    {rank1:8000, decay:0.75},
  beauty:     {rank1:3000, decay:0.80},
  smartphones:{rank1:3500, decay:0.80},
  health:     {rank1:2500, decay:0.80},
  electronics:{rank1:2000, decay:0.82},
  fashion:    {rank1:1800, decay:0.85},
  shoes:      {rank1:1500, decay:0.85},
  toys:       {rank1:1200, decay:0.82},
  home:       {rank1:1200, decay:0.83},
  sports:     {rank1:1000, decay:0.83},
  books:      {rank1: 800, decay:0.78},
  laptops:    {rank1: 500, decay:0.80},
  automotive: {rank1: 600, decay:0.80},
  default:    {rank1:1200, decay:0.82},
};

// ── Category-Specific Review Multipliers (replaces fixed 2% rate) ─────────────
// High engagement (electronics, gadgets): 1 review ≈ 30–55 sales (3–5% rate)
// Standard (fashion, home):               1 review ≈ 60–85 sales (1.5–2% rate)
// Consumables/CPG:                        1 review ≈ 100–150 sales (<1% rate)

const CATEGORY_REVIEW_MULTS: Record<string,{low:number; mid:number; high:number; label:string}> = {
  electronics:{low:30, mid:40, high:55, label:"Electronics/Gadgets — high engagement (30–55×)"},
  smartphones:{low:25, mid:35, high:50, label:"Smartphones — very high engagement (25–50×)"},
  laptops:    {low:30, mid:40, high:55, label:"Laptops — high engagement (30–55×)"},
  books:      {low:30, mid:45, high:65, label:"Books — varies by genre (30–65×)"},
  beauty:     {low:50, mid:65, high:85, label:"Beauty — moderate engagement (50–85×)"},
  health:     {low:60, mid:75, high:100,label:"Health — moderate friction (60–100×)"},
  sports:     {low:50, mid:65, high:80, label:"Sports — moderate engagement (50–80×)"},
  fashion:    {low:60, mid:70, high:85, label:"Apparel/Fashion — standard (60–85×)"},
  shoes:      {low:60, mid:72, high:85, label:"Footwear — standard (60–85×)"},
  home:       {low:65, mid:80, high:100,label:"Home/Kitchen — moderate-low friction (65–100×)"},
  toys:       {low:65, mid:80, high:100,label:"Toys — moderate-low friction (65–100×)"},
  grocery:    {low:100,mid:125,high:150,label:"Grocery/Consumables — low friction (100–150×)"},
  automotive: {low:80, mid:100,high:130,label:"Automotive accessories (80–130×)"},
  default:    {low:55, mid:70, high:90, label:"General merchandise (55–90×)"},
};

// ── Demographic Bottom-Up Data (guardrail layer) ──────────────────────────────
// totalEcomAnnual: annual total e-commerce market in local currency (all categories)

interface RegionDemog { urbanHH:number; totalEcomAnnual:number; }
const REGION_DEMOG: Record<string,RegionDemog> = {
  india:    {urbanHH:110_000_000, totalEcomAnnual:5_800_000_000_000},  // ₹5.8T
  usa:      {urbanHH:125_000_000, totalEcomAnnual:1_100_000_000_000},  // $1.1T
  uk:       {urbanHH:27_000_000,  totalEcomAnnual:  120_000_000_000},  // £120B
  germany:  {urbanHH:38_000_000,  totalEcomAnnual:   97_000_000_000},  // €97B
  australia:{urbanHH:9_000_000,   totalEcomAnnual:   32_000_000_000},
  canada:   {urbanHH:14_000_000,  totalEcomAnnual:   40_000_000_000},
  default:  {urbanHH:50_000_000,  totalEcomAnnual:  200_000_000_000},
};
// Each category's share of total e-commerce market (low / high bounds)
const CAT_ECOM_SHARE: Record<string,{low:number; high:number}> = {
  electronics:{low:0.35,high:0.50}, smartphones:{low:0.25,high:0.38},
  laptops:    {low:0.08,high:0.15}, beauty:      {low:0.03,high:0.06},
  fashion:    {low:0.20,high:0.30}, shoes:       {low:0.04,high:0.09},
  grocery:    {low:0.05,high:0.08}, books:       {low:0.02,high:0.04},
  home:       {low:0.05,high:0.10}, toys:        {low:0.02,high:0.05},
  sports:     {low:0.02,high:0.04}, health:      {low:0.02,high:0.04},
  automotive: {low:0.02,high:0.04}, default:     {low:0.03,high:0.08},
};

function computeDemographicGuardrail(region:RegionInfo, category:string, totalMarketAnnual:number): DemographicGuardrail {
  const d  = REGION_DEMOG[region.region] ?? REGION_DEMOG["default"];
  const sh = CAT_ECOM_SHARE[category]    ?? CAT_ECOM_SHARE["default"];
  const tamLow  = Math.round(d.totalEcomAnnual * sh.low);
  const tamHigh = Math.round(d.totalEcomAnnual * sh.high);
  const tamMid  = Math.round((tamLow + tamHigh) / 2);
  const ratio   = tamMid > 0 ? totalMarketAnnual / tamMid : 1;

  let guardrailStatus: DemographicGuardrail["guardrailStatus"];
  let guardrailNote: string;
  if (ratio > 2.0) {
    guardrailStatus = "exceeds_ceiling";
    guardrailNote = `⚠ BSR estimate is ${ratio.toFixed(1)}× the macro midpoint — may be optimistic. Cross-check with industry reports.`;
  } else if (ratio < 0.05) {
    guardrailStatus = "conservative";
    guardrailNote = `ℹ BSR top-10 sample is ${(ratio*100).toFixed(1)}% of macro TAM — likely a sub-niche or a single sub-category page.`;
  } else {
    guardrailStatus = "within_bounds";
    guardrailNote = `✓ Estimate is ${ratio.toFixed(2)}× the macro midpoint — within plausible bounds for a BSR sub-category sample.`;
  }
  return {demographicTamAnnualLow:tamLow, demographicTamAnnualMid:tamMid,
    demographicTamAnnualHigh:tamHigh, demographicTamMonthlyMid:Math.round(tamMid/12),
    zipfVsDemographicRatio:parseFloat(ratio.toFixed(3)), guardrailStatus, guardrailNote};
}

// ── Revenue Models ────────────────────────────────────────────────────────────

function rankModelCat(rank:number, cat:string): number {
  const a = CATEGORY_BSR_ANCHORS[cat] ?? CATEGORY_BSR_ANCHORS["default"];
  return Math.round(a.rank1 * Math.pow(rank, -a.decay));
}

function reviewModelCat(reviews:number, cat:string): number {
  if (!reviews) return 0;
  const m = CATEGORY_REVIEW_MULTS[cat] ?? CATEGORY_REVIEW_MULTS["default"];
  // lifetime sales = reviews × multiplier → monthly → daily
  return (reviews * m.mid) / 12 / 30;
}

function hybridCat(rank:number, reviews:number, recentReviews:number|undefined, cat:string):
  {units:number; model:string; confidence:"high"|"medium"|"low"} {
  const rankU = rankModelCat(rank, cat);
  const revU  = reviewModelCat(reviews, cat);
  const m     = CATEGORY_REVIEW_MULTS[cat] ?? CATEGORY_REVIEW_MULTS["default"];
  if (recentReviews !== undefined && recentReviews > 0) {
    // Velocity is a leading indicator — weighted most heavily
    const velU = (recentReviews * m.mid) / 30;
    const u    = 0.40*velU + 0.35*rankU + (reviews > 0 ? 0.25*revU : 0);
    return {units:Math.round(u), model:"rank+review+velocity", confidence:"high"};
  }
  if (!reviews) return {units:rankU, model:"rank-only", confidence:"low"};
  const u = 0.60*rankU + 0.40*revU;
  return {units:Math.round(u), model:"rank+review (hybrid)", confidence:"medium"};
}

export function estimateProducts(
  raw: Array<{rank:number; title:string; price:number; rating:number; reviews:number; recentReviews?:number}>,
  category = "default"
): ProductEstimate[] {
  const estimates = raw.map(p => {
    const {units, model, confidence} = hybridCat(p.rank, p.reviews, p.recentReviews, category);
    const monthlyRevenue = p.price > 0 ? Math.round(units * p.price * 30) : 0;
    return {rank:p.rank, title:p.title, price:p.price, rating:p.rating,
      reviews:p.reviews, unitsPerDay:units, monthlyRevenue,
      annualRevenue:monthlyRevenue*12, revenueShare:0, modelUsed:model, confidence};
  });
  const tot = estimates.reduce((a,p) => a+p.monthlyRevenue, 0);
  return estimates.map(p => ({...p,
    revenueShare: tot > 0 ? parseFloat(((p.monthlyRevenue/tot)*100).toFixed(1)) : 0}));
}

// ── Zipf Algebraic TAM (unchanged — already statistically rigorous) ───────────

interface ZipfResult { beta:number; C:number; k:number; maxRank:number; monthlyRevenue:number; multiplier:number; }

function fitZipf(products:ProductEstimate[], avgPrice:number): ZipfResult {
  const k = 0.5;
  const valid = products.filter(p => p.unitsPerDay > 0 && p.price > 0);
  if (valid.length < 2) return {beta:1.0, C:1, k, maxRank:50, monthlyRevenue:0, multiplier:1.5};
  const xs = valid.map(p => Math.log(p.rank+k));
  const ys = valid.map(p => Math.log(p.unitsPerDay));
  const n  = xs.length;
  const mx = xs.reduce((a,b)=>a+b,0)/n, my = ys.reduce((a,b)=>a+b,0)/n;
  const cov = xs.reduce((a,x,i)=>a+(x-mx)*(ys[i]-my),0)/n;
  const vx  = xs.reduce((a,x)=>a+(x-mx)**2,0)/n;
  let beta  = vx > 0 ? -cov/vx : 1.0;
  beta = Math.max(0.4, Math.min(1.8, beta));
  const S   = (r:number) => Math.pow(r+k, -beta);
  const obs = valid.reduce((a,p)=>a+p.unitsPerDay,0);
  const mod = valid.reduce((a,p)=>a+S(p.rank),0);
  const C   = mod > 0 ? obs/mod : obs;
  const thr = 0.001*C*S(1);
  let maxRank = valid.length;
  for (let r=valid.length+1; r<=5000; r++) {
    if (C*S(r) < thr) { maxRank=r-1; break; }
    maxRank=r;
  }
  let tot = 0;
  for (let r=1; r<=maxRank; r++) tot += C*S(r);
  return {beta:parseFloat(beta.toFixed(4)), C, k, maxRank,
    monthlyRevenue:Math.round(tot*avgPrice*30),
    multiplier:parseFloat((tot/(obs||1)).toFixed(3))};
}

// ── Main Build ────────────────────────────────────────────────────────────────

export function buildMarketSummary(
  rawProducts: Array<{rank:number; title:string; price:number; rating:number; reviews:number; recentReviews?:number}>,
  region: RegionInfo, category: string, detectionSource: string
): MarketSummary {
  const cm       = CHANNEL_MIX[category]            ?? CHANNEL_MIX["default"];
  const bsrAnchor= CATEGORY_BSR_ANCHORS[category]   ?? CATEGORY_BSR_ANCHORS["default"];
  const revMult  = CATEGORY_REVIEW_MULTS[category]  ?? CATEGORY_REVIEW_MULTS["default"];

  const products  = estimateProducts(rawProducts, category);
  const top10Mon  = products.reduce((a,p)=>a+p.monthlyRevenue,0);
  const revProds  = products.filter(p=>p.monthlyRevenue>0);
  const avgPrice  = revProds.length ? revProds.reduce((a,p)=>a+p.price,0)/revProds.length : 500;
  const topProd   = products.reduce((a,b)=>a.monthlyRevenue>=b.monthlyRevenue?a:b);
  const velCount  = rawProducts.filter(p=>p.recentReviews && p.recentReviews>0).length;

  const zipf = fitZipf(products, avgPrice);

  const SCALE = 3.5;
  const estAmazonMon = Math.round(top10Mon * SCALE);
  const totMktMon    = Math.round(estAmazonMon / cm.amazonShare);
  const demographic  = computeDemographicGuardrail(region, category, totMktMon*12);

  const algTotMktMon = cm.amazonShare > 0 ? Math.round(zipf.monthlyRevenue/cm.amazonShare) : zipf.monthlyRevenue;

  return {
    region, category, detectionSource, channelNotes:cm.notes,
    amazonSharePct:Math.round(cm.amazonShare*100), scaleFactor:SCALE,
    products, totalProductsAnalyzed:products.length,
    top10MonthlyRevenue:top10Mon, top10AnnualRevenue:top10Mon*12,
    avgProductRevenueMonthly:revProds.length ? Math.round(top10Mon/revProds.length) : 0,
    topProductRevenue:topProd.monthlyRevenue, topProductTitle:topProd.title,
    hasVelocityData:velCount>0, velocityProductCount:velCount,
    categoryReviewMultiplier:revMult, categoryBsrAnchor:bsrAnchor,
    algebraicTamMonthly:zipf.monthlyRevenue, algebraicTamAnnual:zipf.monthlyRevenue*12,
    algebraicTotalMarketMonthly:algTotMktMon, algebraicTotalMarketAnnual:algTotMktMon*12,
    algebraicMultiplier:zipf.multiplier, algebraicBeta:zipf.beta,
    algebraicK:zipf.k, algebraicMaxRank:zipf.maxRank,
    estimatedAmazonMonthly:estAmazonMon, estimatedAmazonAnnual:estAmazonMon*12,
    totalMarketMonthly:totMktMon, totalMarketAnnual:totMktMon*12,
    totalMarketMonthlyLow:Math.round(estAmazonMon/cm.high),
    totalMarketMonthlyHigh:Math.round(estAmazonMon/cm.low),
    demographic, currencySymbol:region.symbol, currency:region.currency,
  };
}
