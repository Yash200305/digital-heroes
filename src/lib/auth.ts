import { cookies } from "next/headers";
import { db, type User } from "./store";

// Demo session: a cookie holding the user id. Replace with Supabase Auth or
// hashed passwords + signed sessions before going live.
export async function getSession(): Promise<User | null> {
  const id = (await cookies()).get("dh_user")?.value;
  return db.users.find(u => u.id === id) ?? null;
}