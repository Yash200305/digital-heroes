import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getProduct } from "@/lib/products";
import { quote, type QuoteInput } from "@/lib/pricing";
import { safeArea, validateDesign, parseCsv, type Design } from "@/lib/print";
import { getOrder, insertOrder, listOrders, nextOrderId, type Order } from "@/lib/store";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const orders = await listOrders(user.role === "admin" ? undefined : user.id);
  return NextResponse.json(orders);
}

async function createOrder(
  customerId: string,
  raw: Partial<QuoteInput> & { csv?: string },
  design: Design,
  preApproved: boolean,
  reorderOf?: string,
): Promise<Order> {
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

  const q = quote(input);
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
    id: await nextOrderId(),
    customerId,
    ...input,
    csv,
    quote: q,
    stage: "PROOF",
    reorderOf,
    createdAt: now,
    proofs: [{
      version: 1,
      design,
      createdAt: now,
      status: preApproved ? "approved" : "pending",
      ...(preApproved ? { decidedBy: customerId, decidedAt: now } : {}),
    }],
  };
  await insertOrder(order);
  return order;
}

export async function POST(req: Request) {
  const user = await getSession();
  if (!user || user.role !== "customer")
    return NextResponse.json({ error: "Sign in as a customer first" }, { status: 401 });

  try {
    const body = await req.json();

    if (body.reorderOf) {
      const src = await getOrder(String(body.reorderOf));
      if (!src || src.customerId !== user.id)
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      const approved = src.proofs.at(-1)!;
      if (approved.status !== "approved")
        return NextResponse.json({ error: "Reorder needs previously approved artwork" }, { status: 409 });
      const order = await createOrder(user.id, src, approved.design, true, src.id);
      return NextResponse.json(order, { status: 201 });
    }

    const order = await createOrder(user.id, body, body.design, false);
    return NextResponse.json(order, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}