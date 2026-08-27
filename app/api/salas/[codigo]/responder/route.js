import { NextResponse } from "next/server";
import { submeterResposta } from "@/lib/sala";

export async function POST(request, { params }) {
  const { codigo } = await params;
  const { jogadorId, perguntaId, texto } = await request.json();

  if (!jogadorId || !perguntaId) {
    return NextResponse.json({ erro: "jogadorId e perguntaId são obrigatórios." }, { status: 400 });
  }

  const resultado = await submeterResposta(codigo, jogadorId, perguntaId, texto || "");
  if (resultado.erro) {
    return NextResponse.json({ erro: resultado.erro }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
