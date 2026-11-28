import { getProduct } from "./products";

export const VAT_RATE = 0.18;
const VOLUME_TIERS = [
  { minQty: 500, discount: 0.15 },
  { minQty: 100, discount: 0.08 },
];

export type QuoteInput = {
  productSlug: string;
  widthMm: number;
  heightMm: number;
  material: string;
  quantity: number;
};

export type Quote = {
  unitPrice: number;
  discount: number;
  subtotal: number;
  tax: number;
  total: number;
  currency: "INR";
};

const r2 = (n: number) => Math.round(n * 100) / 100;
const inRange = (v: number, min: number, max: number) =>
  Number.isFinite(v) && v >= min && v <= max;

// Pure function: runs on the client for the live calculator and on the server
// when the order is placed (the server never trusts a client-sent price).
export function quote(input: QuoteInput): Quote {
  const p = getProduct(input.productSlug);
  if (!p) throw new Error("Unknown product");
  if (!inRange(input.widthMm, p.minW, p.maxW))
    throw new Error(`Width must be between ${p.minW} and ${p.maxW} mm`);
  if (!inRange(input.heightMm, p.minH, p.maxH))
    throw new Error(`Height must be between ${p.minH} and ${p.maxH} mm`);
  if (!Number.isInteger(input.quantity) || input.quantity < 1)
    throw new Error("Quantity must be a whole number of at least 1");
  const mat = p.materials.find(m => m.id === input.material);
  if (!mat) throw new Error("Unknown material");

  const areaCm2 = (input.widthMm * input.heightMm) / 100;
  const unit = (p.basePrice + areaCm2 * p.ratePerCm2) * mat.multiplier;
  const discount = VOLUME_TIERS.find(t => input.quantity >= t.minQty)?.discount ?? 0;
  const subtotal = unit * input.quantity * (1 - discount);
  const tax = subtotal * VAT_RATE;

  return {
    unitPrice: r2(unit * (1 - discount)),
    discount,
    subtotal: r2(subtotal),
    tax: r2(tax),
    total: r2(subtotal + tax),
    currency: "INR",
  };
}