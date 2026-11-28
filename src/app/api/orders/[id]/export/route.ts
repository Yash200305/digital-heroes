import { db } from "@/lib/store";
import { getSession } from "@/lib/auth";
import { getProduct } from "@/lib/products";
import { parseCsv, renderRow } from "@/lib/print";

// Admin-only print output. GET -> manifest CSV; GET ?row=N -> SVG for that data row.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user || user.role !== "admin") return new Response("Forbidden", { status: 403 });

  const { id } = await params;
  const order = db.orders.find(o => o.id === id);
  if (!order) return new Response("Not found", { status: 404 });

  const latest = order.proofs.at(-1);
  if (!latest || latest.status !== "approved")
    return new Response("Print files unlock only after the proof is approved", { status: 409 });

  const product = getProduct(order.productSlug)!;
  const rows: Record<string, string>[] = order.csv ? parseCsv(order.csv) : [{}];
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  // Naming convention from the PRD: OrderID_ProductType_Date_Output
  const nameOf = (i: number) =>
    `${order.id}_${product.productCode}_${date}_${String(i + 1).padStart(3, "0")}`;

  const rowParam = new URL(req.url).searchParams.get("row");

  if (rowParam === null) {
    const lines = ["filename,overflow,font_sizes_mm"];
    rows.forEach((r, i) => {
      const { overflow, sizes } = renderRow(latest.design, r, order.widthMm, order.heightMm);
      lines.push(`${nameOf(i)}.svg,${overflow},${sizes.join(" ")}`);
    });
    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${order.id}_manifest.csv"`,
      },
    });
  }

  const i = Number(rowParam) - 1;
  if (!rows[i]) return new Response("No such row", { status: 404 });
  const { svg } = renderRow(latest.design, rows[i], order.widthMm, order.heightMm);
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Content-Disposition": `attachment; filename="${nameOf(i)}.svg"`,
    },
  });
}