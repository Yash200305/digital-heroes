"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  orderId: string;
  role: "customer" | "admin";
  stage: string;
  latestStatus: string;
  nextStage?: string;
};

const btn = "rounded bg-neutral-900 px-3 py-1.5 text-sm text-white disabled:opacity-40";

export default function OrderActions({ orderId, role, latestStatus, nextStage }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function send(url: string, method: string, body?: object) {
    setBusy(true);
    setMsg("");
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? "Done" : data.error ?? "Something went wrong");
    router.refresh();
  }

  const patch = `/api/orders/${orderId}`;

  if (role === "customer") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} disabled={busy || latestStatus !== "pending"}
          onClick={() => send(patch, "PATCH", { action: "approve" })}>Approve proof</button>
        <button className={btn} disabled={busy || latestStatus !== "pending"}
          onClick={() => {
            const note = prompt("What should change?") ?? "";
            send(patch, "PATCH", { action: "request_changes", note });
          }}>Request changes</button>
        <button className={btn} disabled={busy}
          onClick={() => send("/api/orders", "POST", { reorderOf: orderId })}>Reorder</button>
        {msg && <span className="text-sm">{msg}</span>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button className={btn} disabled={busy}
        onClick={() => send(patch, "PATCH", { action: "new_proof" })}>New proof</button>
      {nextStage && (
        <button className={btn} disabled={busy}
          onClick={() => send(patch, "PATCH", { action: "advance" })}>Advance → {nextStage}</button>
      )}
      {msg && <span className="text-sm">{msg}</span>}
    </div>
  );
}