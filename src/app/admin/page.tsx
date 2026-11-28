import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db, STAGES } from "@/lib/store";
import { getProduct } from "@/lib/products";
import OrderActions from "@/components/OrderActions";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ stage?: string }> }) {
  await connection();
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login");

  const { stage } = await searchParams;
  const orders = db.orders.filter(o => !stage || o.stage === stage);
  const revenue = db.orders.reduce((sum, o) => sum + o.quote.total, 0);

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Production pipeline</h1>
      <p className="text-sm">Orders: {db.orders.length} · Revenue incl. VAT: ₹{revenue.toFixed(2)}</p>
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="underline" href="/admin">All</Link>
        {STAGES.map(s => <Link key={s} className="underline" href={`/admin?stage=${s}`}>{s}</Link>)}
      </nav>
      <table className="w-full border text-sm">
        <thead className="bg-neutral-100 text-left">
          <tr>
            <th className="p-2">Order</th><th>Customer</th><th>Product</th><th>Qty</th>
            <th>Total</th><th>Stage</th><th>Proof</th><th>Print files</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(o => {
            const latest = o.proofs.at(-1)!;
            const approved = latest.status === "approved";
            const nextStage = STAGES[STAGES.indexOf(o.stage) + 1];
            return (
              <tr key={o.id} className="border-t align-top">
                <td className="p-2">{o.id}</td>
                <td>{db.users.find(u => u.id === o.customerId)?.name}</td>
                <td>{getProduct(o.productSlug)?.name}</td>
                <td>{o.quantity}</td>
                <td>₹{o.quote.total.toFixed(2)}</td>
                <td>{o.stage}</td>
                <td>v{latest.version} · {latest.status}</td>
                <td>
                  {approved ? (
                    <>
                      <a className="underline" href={`/api/orders/${o.id}/export`}>Manifest CSV</a><br />
                      <a className="underline" href={`/api/orders/${o.id}/export?row=1`}>Row 1 SVG</a>
                    </>
                  ) : "Locked until approval"}
                </td>
                <td>
                  <OrderActions orderId={o.id} role="admin" stage={o.stage}
                    latestStatus={latest.status} nextStage={nextStage} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </main>
  );
}