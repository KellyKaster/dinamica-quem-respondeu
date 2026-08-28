import { NextResponse } from "next/server";
import { encerrarSessaoAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST() {
  await encerrarSessaoAdmin();
  return NextResponse.json({ ok: true });
}
