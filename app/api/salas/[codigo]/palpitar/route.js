import { NextResponse } from "next/server";
import { submeterPalpites } from "@/lib/sala";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request, { params }) {
  const { codigo } = await params;
  const { jogadorId, palpites } = await request.json();

  if (!jogadorId) {
    return NextResponse.json({ erro: "jogadorId é obrigatório." }, { status: 400 });
  }

  const resultado = await submeterPalpites(codigo, jogadorId, palpites || {});
  if (resultado.erro) {
    return NextResponse.json({ erro: resultado.erro }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
