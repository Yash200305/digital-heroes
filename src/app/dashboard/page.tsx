import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/store";
import { getProduct } from "@/lib/products";
import OrderActions from "@/components/OrderActions";

export default async function Dashboard() {
  await connection();
  const user = await getSession();
  if (!user) redirect("/login");

  // Customers only ever see their own orders and never production files.
  const orders = db.orders.filter(o => o.customerId === user.id);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Hi {user.name}</h1>
      {orders.length === 0 && (
        <p>No orders yet. <Link className="underline" href="/">Browse products</Link>.</p>
      )}
      {orders.map(o => {
        const latest = o.proofs.at(-1)!;
        return (
          <section key={o.id} className="space-y-2 rounded border bg-white p-4">
            <div className="flex justify-between">
              <strong>{o.id} · {getProduct(o.productSlug)?.name}</strong>
              <span className="text-sm">{o.stage}</span>
            </div>
            <p className="text-sm">
              {o.quantity} units · {o.widthMm}×{o.heightMm} mm · ₹{o.quote.total.toFixed(2)} incl. VAT
            </p>
            <p className="text-sm">
              Proof v{latest.version}: <b>{latest.status}</b>
              {latest.note && ` — "${latest.note}"`}
            </p>
            <OrderActions orderId={o.id} role="customer" stage={o.stage} latestStatus={latest.status} />
          </section>
        );
      })}
    </main>
  );
}