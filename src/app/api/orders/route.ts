import { NextResponse } from "next/server";
import { db, nextOrderId, type Order } from "@/lib/store";
import { getSession } from "@/lib/auth";
import { getProduct } from "@/lib/products";
import { quote, type QuoteInput } from "@/lib/pricing";
import { parseCsv, safeArea, validateDesign, type Design } from "@/lib/print";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const orders = user.role === "admin" ? db.orders : db.orders.filter(o => o.customerId === user.id);
  return NextResponse.json(orders);
}

// Server-side order creation: price, geometry and CSV are all re-validated here.
function createOrder(
  customerId: string,
  raw: Partial<QuoteInput> & { csv?: string },
  design: Design,
  preApproved: boolean,
  reorderOf?: string,
): Order {
  if (!Array.isArray(design?.elements)) throw new Error("Design is required");

  const input: QuoteInput = {
    productSlug: String(raw.productSlug),
    widthMm: Number(raw.widthMm),
    heightMm: Number(raw.heightMm),
    material: String(raw.material),
    quantity: Number(raw.quantity),
  };
  const product = getProduct(input.productSlug);
  if (!product) throw new Error("Unknown product");

  const q = quote(input); // throws on invalid options
  const errors = validateDesign(design, safeArea(input.widthMm, input.heightMm, product.inset));
  if (errors.length) throw new Error(errors.join("; "));

  const csv = raw.csv ? String(raw.csv) : undefined;
  if (csv) {
    const rows = parseCsv(csv);
    if (rows.length === 0) throw new Error("CSV has no data rows");
    if (rows.length > 5000) throw new Error("CSV is limited to 5000 rows per order");
  }

  const now = new Date().toISOString();
  const order: Order = {
    id: nextOrderId(), customerId, ...input, csv, quote: q,
    stage: "PROOF", reorderOf, createdAt: now,
    proofs: [{
      version: 1, design, createdAt: now,
      status: preApproved ? "approved" : "pending",
      ...(preApproved ? { decidedBy: customerId, decidedAt: now } : {}),
    }],
  };
  db.orders.unshift(order);
  return order;
}

export async function POST(req: Request) {
  const user = await getSession();
  if (!user || user.role !== "customer")
    return NextResponse.json({ error: "Sign in as a customer first" }, { status: 401 });

  try {
    const body = await req.json();

    if (body.reorderOf) {
      // One-click reorder: reuse previously approved artwork, no redesign needed.
      const src = db.orders.find(o => o.id === body.reorderOf && o.customerId === user.id);
      if (!src) return NextResponse.json({ error: "Order not found" }, { status: 404 });
      const approved = src.proofs.at(-1)!;
      if (approved.status !== "approved")
        return NextResponse.json({ error: "Reorder needs previously approved artwork" }, { status: 409 });
      const order = createOrder(user.id, src, approved.design, true, src.id);
      return NextResponse.json(order, { status: 201 });
    }

    const order = createOrder(user.id, body, body.design, false);
    return NextResponse.json(order, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}