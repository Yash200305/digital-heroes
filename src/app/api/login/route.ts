import { NextResponse } from "next/server";
import { getUserByCredentials } from "@/lib/store";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  const user = await getUserByCredentials(String(email ?? ""), String(password ?? ""));
  if (!user) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });

  const res = NextResponse.json({ role: user.role });
  res.cookies.set("dh_user", user.id, { httpOnly: true, sameSite: "lax", path: "/" });
  return res;
}