// In-memory store. Survives hot reloads via globalThis but resets on server restart.
// Swap these functions for Supabase queries when you add persistence.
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

type Db = { users: User[]; orders: Order[]; seq: number };

const g = globalThis as unknown as { __dh?: Db };
export const db: Db = (g.__dh ??= {
  users: [
    { id: "c1", email: "customer@example.com", password: "demo", role: "customer", name: "Demo Customer" },
    { id: "a1", email: "admin@example.com", password: "admin", role: "admin", name: "Admin" },
  ],
  orders: [],
  seq: 1000,
});

export const nextOrderId = () => `DH${++db.seq}`;