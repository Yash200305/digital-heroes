import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { listOrders, STAGES } from "@/lib/store";
import { getProduct } from "@/lib/products";
import OrderActions from "@/components/OrderActions";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ stage?: string }> }) {
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login");

  const { stage } = await searchParams;
  const all = await listOrders();
  const orders = all.filter(o => !stage || o.stage === stage);
  const revenue = all.reduce((sum, o) => sum + o.quote.total, 0);

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Production pipeline</h1>
      <p className="text-sm">Orders: {all.length} · Revenue incl. VAT: ₹{revenue.toFixed(2)}</p>
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="underline" href="/admin">All</Link>
        {STAGES.map(s => <Link key={s} className="underline" href={`/admin?stage=${s}`}>{s}</Link>)}
      </nav>
      <table className="w-full border text-sm">
        <thead className="bg-neutral-100 text-left">
          <tr>
            <th className="px-2 py-2">Order</th>
            <th className="px-2 py-2">Customer</th>
            <th className="px-2 py-2">Product</th>
            <th className="px-2 py-2">Qty</th>
            <th className="px-2 py-2">Total</th>
            <th className="px-2 py-2">Stage</th>
            <th className="px-2 py-2">Proof</th>
            <th className="px-2 py-2">Print files</th>
            <th className="px-2 py-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(o => {
            const latest = o.proofs.at(-1)!;
            const approved = latest.status === "approved";
            const nextStage = STAGES[STAGES.indexOf(o.stage) + 1];
            return (
              <tr key={o.id} className="border-t align-top">
                <td className="px-2 py-2">{o.id}</td>
                <td className="px-2 py-2">{o.customerName}</td>
                <td className="px-2 py-2">{getProduct(o.productSlug)?.name}</td>
                <td className="px-2 py-2">{o.quantity}</td>
                <td className="px-2 py-2">₹{o.quote.total.toFixed(2)}</td>
                <td className="px-2 py-2">{o.stage}</td>
                <td className="px-2 py-2">v{latest.version} · {latest.status}</td>
                <td className="px-2 py-2">
                  {approved ? (
                    <>
                      <a className="underline" href={`/api/orders/${o.id}/export`}>Manifest CSV</a><br />
                      <a className="underline" href={`/api/orders/${o.id}/export?row=1`}>Row 1 SVG</a>
                    </>
                  ) : "Locked until approval"}
                </td>
                <td className="px-2 py-2">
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