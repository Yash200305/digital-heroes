import Link from "next/link";
import { PRODUCTS } from "@/lib/products";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-2 text-3xl font-bold">Six divisions. One platform.</h1>
      <p className="mb-6 text-neutral-600">Configure, price, design and proof your print order online.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.map(p => (
          <Link key={p.slug} href={`/products/${p.slug}`}
            className="rounded-xl border bg-white p-5 transition hover:shadow">
            <h2 className="font-semibold">{p.name}</h2>
            <p className="text-sm text-neutral-600">{p.blurb}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}