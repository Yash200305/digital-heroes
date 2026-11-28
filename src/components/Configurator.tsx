"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/products";
import { quote } from "@/lib/pricing";
import { clampToSafe, fitFont, safeArea, validateDesign, type DesignElement } from "@/lib/print";

const SCALE = 3; // preview pixels per mm

export default function Configurator({ product }: { product: Product }) {
  const router = useRouter();
  const [w, setW] = useState(product.defaultW);
  const [h, setH] = useState(product.defaultH);
  const [material, setMaterial] = useState(product.materials[0].id);
  const [quantity, setQuantity] = useState(100);
  const [csv, setCsv] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [elements, setElements] = useState<DesignElement[]>(() => {
    const s = safeArea(product.defaultW, product.defaultH, product.inset);
    return [{
      id: "e1", type: "text", text: "Your text",
      x: s.x + 2, y: s.y + 2, w: s.w - 4, h: Math.min(15, s.h - 4),
      fontSize: 12, minFont: 6, maxFont: 24, color: "#111111",
    }];
  });

  const safe = safeArea(w, h, product.inset);
  const errors = validateDesign({ elements }, safe);

  // Live pricing: same pure function the server uses when the order is placed.
  const pricing = useMemo(() => {
    try {
      return { quote: quote({ productSlug: product.slug, widthMm: w, heightMm: h, material, quantity }), error: "" };
    } catch (e) {
      return { quote: null, error: (e as Error).message };
    }
  }, [product.slug, w, h, material, quantity]);

  const update = (id: string, patch: Partial<DesignElement>) =>
    setElements(els => els.map(el => (el.id === id ? { ...el, ...patch } : el)));

  const addText = () =>
    setElements(els => [...els, {
      id: `e${Date.now()}`, type: "text", text: "New text",
      x: safe.x, y: safe.y, w: safe.w, h: Math.min(10, safe.h),
      fontSize: 10, minFont: 5, maxFont: 20, color: "#111111",
    }]);

  async function submit() {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productSlug: product.slug, widthMm: w, heightMm: h, material, quantity,
        csv: csv.trim() || undefined, design: { elements },
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) { setMsg(data.error); return; }
    router.push("/dashboard");
  }

  const fields = ["x", "y", "w", "h", "fontSize"] as const;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <section className="space-y-4">
        <div className="overflow-auto rounded border bg-neutral-200 p-4">
          <div className="relative bg-white shadow" style={{ width: w * SCALE, height: h * SCALE }}>
            <div
              className="pointer-events-none absolute border border-dashed border-emerald-600"
              style={{ left: safe.x * SCALE, top: safe.y * SCALE, width: safe.w * SCALE, height: safe.h * SCALE }}
            />
            {elements.map(el => {
              const { size, overflow } = fitFont(el.text, { w: el.w, h: el.h }, el.minFont, el.maxFont, el.fontSize);
              return (
                <div key={el.id} className="absolute overflow-hidden leading-none"
                  style={{
                    left: el.x * SCALE, top: el.y * SCALE, width: el.w * SCALE, height: el.h * SCALE,
                    fontSize: size * SCALE, color: overflow ? "#dc2626" : el.color,
                  }}>
                  {el.text}
                </div>
              );
            })}
          </div>
        </div>
        <p className="text-xs text-neutral-500">Dashed line = printable-safe area. Use {"{{column}}"} in text for CSV rows.</p>
      </section>

      <aside className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <label>Width (mm)
            <input type="number" className="mt-1 w-full rounded border px-2 py-1" value={w} onChange={e => setW(Number(e.target.value))} />
          </label>
          <label>Height (mm)
            <input type="number" className="mt-1 w-full rounded border px-2 py-1" value={h} onChange={e => setH(Number(e.target.value))} />
          </label>
          <label className="col-span-2">Material
            <select className="mt-1 w-full rounded border px-2 py-1" value={material} onChange={e => setMaterial(e.target.value)}>
              {product.materials.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <label className="col-span-2">Quantity
            <input type="number" className="mt-1 w-full rounded border px-2 py-1" value={quantity} onChange={e => setQuantity(Number(e.target.value))} />
          </label>
        </div>

        <div className="space-y-1 rounded border bg-white p-4 text-sm">
          {pricing.quote ? (
            <>
              <div>Unit: ₹{pricing.quote.unitPrice.toFixed(2)}
                {pricing.quote.discount > 0 && <span className="text-emerald-700"> (−{Math.round(pricing.quote.discount * 100)}% volume)</span>}
              </div>
              <div>Subtotal: ₹{pricing.quote.subtotal.toFixed(2)}</div>
              <div>VAT: ₹{pricing.quote.tax.toFixed(2)}</div>
              <div className="text-lg font-semibold">Total: ₹{pricing.quote.total.toFixed(2)}</div>
            </>
          ) : <p className="text-red-600">{pricing.error}</p>}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Design</h3>
            <div className="flex gap-3 text-sm">
              <button onClick={addText} className="underline">Add text</button>
              <button onClick={() => setElements(els => els.map(el => clampToSafe(el, safe)))} className="underline">Auto-fit</button>
            </div>
          </div>
          {errors.map(e => <p key={e} className="text-sm text-red-600">{e}</p>)}
          {elements.map(el => (
            <div key={el.id} className="space-y-2 rounded border bg-white p-3">
              <input className="w-full rounded border px-2 py-1 text-sm" value={el.text} onChange={e => update(el.id, { text: e.target.value })} />
              <div className="grid grid-cols-5 gap-1 text-xs">
                {fields.map(k => (
                  <label key={k}>{k}
                    <input type="number" step="0.5" className="w-full rounded border px-1 py-0.5" value={el[k]}
                      onChange={e => update(el.id, { [k]: Number(e.target.value) } as Partial<DesignElement>)} />
                  </label>
                ))}
              </div>
              <button onClick={() => setElements(els => els.filter(x => x.id !== el.id))} className="text-xs text-red-600 underline">Remove</button>
            </div>
          ))}
        </div>

        <label className="block text-sm">Variable data CSV (optional)
          <textarea rows={4} className="mt-1 w-full rounded border px-2 py-1 font-mono text-xs"
            placeholder={"name,number\nAsha,101\nRavi,102"} value={csv} onChange={e => setCsv(e.target.value)} />
        </label>

        {msg && <p className="text-sm text-red-600">{msg}</p>}
        <button onClick={submit} disabled={busy || !pricing.quote || errors.length > 0}
          className="w-full rounded bg-neutral-900 py-3 text-white disabled:opacity-40">
          {busy ? "Placing order…" : "Place order & request proof"}
        </button>
      </aside>
    </div>
  );
}