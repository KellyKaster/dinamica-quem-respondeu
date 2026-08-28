import { NextResponse } from "next/server";
import { entrarNaSala } from "@/lib/sala";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request, { params }) {
  const { codigo } = await params;
  const { nome } = await request.json();

  const resultado = await entrarNaSala(codigo, nome || "");
  if (resultado.erro) {
    return NextResponse.json({ erro: resultado.erro }, { status: 400 });
  }

  return NextResponse.json({ jogadorId: resultado.jogadorId, codigo });
}
