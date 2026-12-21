import { prisma } from "@/lib/db";

/*
 * Shop data for the public website: product lists, one product, and pricing a cart.
 * Prices are always worked out here on the server from the database, never taken
 * from what the browser sends.
 */

export interface ProductOptionValue {
  label: string;
  extraCents: number;
}
export interface ProductOption {
  name: string;
  values: ProductOptionValue[];
}
export interface ProductSpec {
  label: string;
  value: string;
  confirmed: boolean;
}

export interface ShopProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  subtitle: string | null;
  description: string;
  priceCents: number | null;
  priceLabel: string;
  priceNote: string | null;
  imageUrl: string;
  bannerUrl: string | null;
  gallery: string[];
  specs: ProductSpec[];
  options: ProductOption[];
  featured: boolean;
  createdAt: Date;
  trackStock: boolean;
  stockQuantity: number;
  /** How many can go in one order: null = no limit (made to order) */
  maxQuantity: number | null;
  /** Can be bought online: has a price and is available */
  buyable: boolean;
  availability: "IN_STOCK" | "LOW" | "OUT" | "MADE_TO_ORDER" | "QUOTE";
}

const MAX_PER_LINE = 99;

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function parseOptions(value: string | null | undefined): ProductOption[] {
  const raw = parseJson<unknown>(value, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .map((o) => {
      const opt = o as { name?: unknown; values?: unknown };
      const name = typeof opt.name === "string" ? opt.name.trim() : "";
      const values = Array.isArray(opt.values)
        ? opt.values
            .map((v) => {
              const val = v as { label?: unknown; extraCents?: unknown };
              const label = typeof val.label === "string" ? val.label.trim() : "";
              const extra = typeof val.extraCents === "number" && Number.isFinite(val.extraCents) ? Math.round(val.extraCents) : 0;
              return { label, extraCents: Math.max(0, extra) };
            })
            .filter((v) => v.label)
        : [];
      return { name, values };
    })
    .filter((o) => o.name && o.values.length > 0);
}

export function parseSpecs(value: string | null | undefined): ProductSpec[] {
  const raw = parseJson<unknown>(value, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) => {
      const spec = s as { label?: unknown; value?: unknown; confirmed?: unknown };
      return {
        label: typeof spec.label === "string" ? spec.label.trim() : "",
        value: typeof spec.value === "string" ? spec.value.trim() : "",
        confirmed: spec.confirmed !== false,
      };
    })
    .filter((s) => s.label && s.value);
}

export function parseGallery(value: string | null | undefined): string[] {
  const raw = parseJson<unknown>(value, []);
  return Array.isArray(raw) ? raw.filter((u): u is string => typeof u === "string" && u.trim().length > 0) : [];
}

type ProductRecord = Awaited<ReturnType<typeof prisma.product.findFirstOrThrow>>;

function toShopProduct(p: ProductRecord): ShopProduct {
  const lowAt = Math.max(0, p.lowStockThreshold);
  let availability: ShopProduct["availability"];
  if (p.priceCents == null) availability = "QUOTE";
  else if (!p.trackStock) availability = "MADE_TO_ORDER";
  else if (p.stockQuantity <= 0) availability = "OUT";
  else if (p.stockQuantity <= lowAt) availability = "LOW";
  else availability = "IN_STOCK";

  const buyable = availability !== "QUOTE" && availability !== "OUT";
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category,
    subtitle: p.subtitle,
    description: p.description,
    priceCents: p.priceCents,
    priceLabel: p.priceLabel,
    priceNote: p.priceNote,
    imageUrl: p.imageUrl,
    bannerUrl: p.bannerUrl,
    gallery: parseGallery(p.galleryJson),
    specs: parseSpecs(p.specsJson),
    options: parseOptions(p.optionsJson),
    featured: p.featured,
    createdAt: p.createdAt,
    trackStock: p.trackStock,
    stockQuantity: p.stockQuantity,
    maxQuantity: p.trackStock ? Math.min(MAX_PER_LINE, Math.max(0, p.stockQuantity)) : MAX_PER_LINE,
    buyable,
    availability,
  };
}

/** Published products: featured first, then newest */
export async function getShopProducts(): Promise<ShopProduct[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { published: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });
    return rows.map(toShopProduct);
  } catch (err) {
    console.error("[shop] could not load products", err);
    return [];
  }
}

export async function getShopProduct(slug: string): Promise<ShopProduct | null> {
  const row = await prisma.product.findFirst({ where: { slug, published: true } });
  return row ? toShopProduct(row) : null;
}

export function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/* ---------- Pricing a cart ---------- */

export interface CartLineInput {
  productId: string;
  quantity: number;
  options?: Record<string, string>;
}

export interface PricedLine {
  key: string;
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  options: Record<string, string>;
  /** The order line's name, with the chosen options */
  label: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  maxQuantity: number | null;
  /** Set when the line can't be bought as it is */
  problem: string | null;
}

export function lineKey(productId: string, options: Record<string, string>) {
  const parts = Object.keys(options)
    .sort()
    .map((k) => `${k}=${options[k]}`);
  return [productId, ...parts].join("|");
}

/**
 * Checks every line against the database: product still for sale, options valid,
 * enough stock. Returns the lines with today's prices and any problems.
 */
export async function priceCart(input: CartLineInput[]) {
  const ids = [...new Set(input.map((l) => l.productId))];
  const rows = ids.length ? await prisma.product.findMany({ where: { id: { in: ids }, published: true } }) : [];
  const byId = new Map(rows.map((r) => [r.id, toShopProduct(r)]));

  // Lines of the same product share its stock
  const wanted = new Map<string, number>();
  for (const l of input) wanted.set(l.productId, (wanted.get(l.productId) ?? 0) + l.quantity);

  const lines: PricedLine[] = [];
  for (const l of input) {
    const p = byId.get(l.productId);
    const quantity = Math.max(1, Math.min(MAX_PER_LINE, Math.floor(l.quantity) || 1));
    if (!p) {
      lines.push({
        key: lineKey(l.productId, l.options ?? {}),
        productId: l.productId,
        slug: "",
        name: "Product no longer available",
        imageUrl: "",
        options: l.options ?? {},
        label: "Product no longer available",
        unitPriceCents: 0,
        quantity,
        lineTotalCents: 0,
        maxQuantity: 0,
        problem: "This product is no longer in the shop. Remove it to continue.",
      });
      continue;
    }

    // Keep only real options, and require a choice for each
    const chosen: Record<string, string> = {};
    let extra = 0;
    let problem: string | null = null;
    for (const opt of p.options) {
      const pick = l.options?.[opt.name];
      const value = opt.values.find((v) => v.label === pick);
      if (!value) {
        problem = problem ?? `Choose a ${opt.name.toLowerCase()} for this product.`;
        continue;
      }
      chosen[opt.name] = value.label;
      extra += value.extraCents;
    }

    if (!problem && p.availability === "QUOTE") problem = "This product is priced on request. Call or request a quote.";
    if (!problem && p.availability === "OUT") problem = "Sold out right now.";
    if (!problem && p.trackStock && (wanted.get(p.id) ?? 0) > p.stockQuantity) {
      problem = `Only ${p.stockQuantity} left in stock.`;
    }

    const unit = (p.priceCents ?? 0) + extra;
    const optText = Object.entries(chosen)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    lines.push({
      key: lineKey(p.id, chosen),
      productId: p.id,
      slug: p.slug,
      name: p.name,
      imageUrl: p.imageUrl,
      options: chosen,
      label: optText ? `${p.name} (${optText})` : p.name,
      unitPriceCents: unit,
      quantity,
      lineTotalCents: unit * quantity,
      maxQuantity: p.maxQuantity,
      problem,
    });
  }

  const subtotalCents = lines.reduce((sum, l) => sum + (l.problem ? 0 : l.lineTotalCents), 0);
  return { lines, subtotalCents, ok: lines.length > 0 && lines.every((l) => !l.problem) };
}
