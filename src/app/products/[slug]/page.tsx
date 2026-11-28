import { notFound } from "next/navigation";
import { getProduct } from "@/lib/products";
import Configurator from "@/components/Configurator";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="text-3xl font-bold">{product.name}</h1>
      <p className="mb-6 text-neutral-600">{product.blurb}</p>
      <Configurator product={product} />
    </main>
  );
}