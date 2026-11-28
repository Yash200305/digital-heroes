import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { addProof, decideProof, getOrder, setStage, STAGES } from "@/lib/store";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await params;
  const order = await getOrder(id);
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.role === "customer" && order.customerId !== user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const latest = order.proofs.at(-1);
  const now = new Date().toISOString();
  const isAdmin = user.role === "admin";

  try {
    switch (body.action) {
      case "approve": {
        if (isAdmin) return NextResponse.json({ error: "Customers approve proofs" }, { status: 403 });
        if (!latest || latest.status !== "pending")
          return NextResponse.json({ error: "No pending proof to approve" }, { status: 400 });
        await decideProof(id, latest.version, { status: "approved", decided_by: user.email, decided_at: now });
        break;
      }
      case "request_changes": {
        if (isAdmin) return NextResponse.json({ error: "Customers request changes" }, { status: 403 });
        if (!latest || latest.status !== "pending")
          return NextResponse.json({ error: "No pending proof" }, { status: 400 });
        await decideProof(id, latest.version, {
          status: "changes_requested",
          note: String(body.note ?? "").slice(0, 500),
          decided_by: user.email,
          decided_at: now,
        });
        break;
      }
      case "new_proof": {
        if (!isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        if (!latest) return NextResponse.json({ error: "No proof exists" }, { status: 400 });
        await addProof(id, { version: latest.version + 1, design: latest.design, status: "pending", createdAt: now });
        break;
      }
      case "advance": {
        if (!isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        const i = STAGES.indexOf(order.stage);
        if (i >= STAGES.length - 1) return NextResponse.json({ error: "Already completed" }, { status: 400 });
        const next = STAGES[i + 1];
        if (next === "PRODUCTION" && latest?.status !== "approved")
          return NextResponse.json({ error: "Proof must be approved before production" }, { status: 409 });
        await setStage(id, next);
        break;
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 409 });
  }

  return NextResponse.json(await getOrder(id));
}