import { supabase } from "./supabase";
import type { Design } from "./print";
import type { Quote } from "./pricing";

export const STAGES = ["QUOTE", "ORDER", "ARTWORK", "PROOF", "PRODUCTION", "COMPLETED"] as const;
export type Stage = (typeof STAGES)[number];

export type User = {
  id: string; email: string; password: string; role: "customer" | "admin"; name: string;
};

export type Proof = {
  version: number;
  design: Design;
  status: "pending" | "changes_requested" | "approved";
  note?: string;
  createdAt: string;
  decidedBy?: string;
  decidedAt?: string;
};

export type Order = {
  id: string;
  customerId: string;
  customerName?: string;
  productSlug: string;
  widthMm: number;
  heightMm: number;
  material: string;
  quantity: number;
  csv?: string;
  quote: Quote;
  stage: Stage;
  proofs: Proof[];
  reorderOf?: string;
  createdAt: string;
};

type ProofRow = {
  order_id: string; version: number; design: Design; status: Proof["status"];
  note: string | null; decided_by: string | null; decided_at: string | null; created_at: string;
};

type OrderRow = {
  id: string; customer_id: string; product_slug: string; width_mm: number; height_mm: number;
  material: string; quantity: number; csv: string | null; quote: Quote; stage: Stage;
  reorder_of: string | null; created_at: string; proofs: ProofRow[]; customer: { name: string } | null;
};

const ORDER_SELECT = "*, proofs(*), customer:users!customer_id(name)";

const toProof = (r: ProofRow): Proof => ({
  version: r.version,
  design: r.design,
  status: r.status,
  note: r.note ?? undefined,
  createdAt: r.created_at,
  decidedBy: r.decided_by ?? undefined,
  decidedAt: r.decided_at ?? undefined,
});

const toOrder = (r: OrderRow): Order => ({
  id: r.id,
  customerId: r.customer_id,
  customerName: r.customer?.name,
  productSlug: r.product_slug,
  widthMm: r.width_mm,
  heightMm: r.height_mm,
  material: r.material,
  quantity: r.quantity,
  csv: r.csv ?? undefined,
  quote: r.quote,
  stage: r.stage,
  reorderOf: r.reorder_of ?? undefined,
  createdAt: r.created_at,
  proofs: [...r.proofs].sort((a, b) => a.version - b.version).map(toProof),
});

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T | null {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export async function getUserByCredentials(email: string, password: string): Promise<User | null> {
  return unwrap(
    await supabase.from("users").select("*").eq("email", email).eq("password", password).maybeSingle(),
  ) as User | null;
}

export async function getUserById(id: string): Promise<User | null> {
  return unwrap(await supabase.from("users").select("*").eq("id", id).maybeSingle()) as User | null;
}

export async function listOrders(customerId?: string): Promise<Order[]> {
  let q = supabase.from("orders").select(ORDER_SELECT).order("created_at", { ascending: false });
  if (customerId) q = q.eq("customer_id", customerId);
  const rows = (unwrap(await q) as OrderRow[] | null) ?? [];
  return rows.map(toOrder);
}

export async function getOrder(id: string): Promise<Order | null> {
  const row = unwrap(
    await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle(),
  ) as OrderRow | null;
  return row ? toOrder(row) : null;
}

export async function nextOrderId(): Promise<string> {
  const id = unwrap(await supabase.rpc("next_order_id")) as string | null;
  if (!id) throw new Error("Could not allocate an order ID");
  return id;
}

export async function insertOrder(order: Order): Promise<void> {
  const { error } = await supabase.from("orders").insert({
    id: order.id,
    customer_id: order.customerId,
    product_slug: order.productSlug,
    width_mm: order.widthMm,
    height_mm: order.heightMm,
    material: order.material,
    quantity: order.quantity,
    csv: order.csv ?? null,
    quote: order.quote,
    stage: order.stage,
    reorder_of: order.reorderOf ?? null,
  });
  if (error) throw new Error(error.message);
  try {
    for (const p of order.proofs) await addProof(order.id, p);
  } catch (e) {
    await supabase.from("orders").delete().eq("id", order.id);
    throw e;
  }
}

export async function addProof(orderId: string, p: Proof): Promise<void> {
  const { error } = await supabase.from("proofs").insert({
    order_id: orderId,
    version: p.version,
    design: p.design,
    status: p.status,
    note: p.note ?? null,
    decided_by: p.decidedBy ?? null,
    decided_at: p.decidedAt ?? null,
  });
  if (error) throw new Error(error.message);
}

// Only a pending proof can be decided. This stops double clicks from overwriting a decision.
export async function decideProof(
  orderId: string,
  version: number,
  decision: { status: "approved" | "changes_requested"; note?: string; decided_by: string; decided_at: string },
): Promise<void> {
  const { data, error } = await supabase
    .from("proofs")
    .update({ status: decision.status, note: decision.note ?? null, decided_by: decision.decided_by, decided_at: decision.decided_at })
    .eq("order_id", orderId)
    .eq("version", version)
    .eq("status", "pending")
    .select("version");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("This proof has already been decided");
}

export async function setStage(orderId: string, stage: Stage): Promise<void> {
  const { error } = await supabase.from("orders").update({ stage }).eq("id", orderId);
  if (error) throw new Error(error.message);
}