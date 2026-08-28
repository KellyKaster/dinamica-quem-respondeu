import { NextResponse } from "next/server";
import { ehAdmin } from "@/lib/auth";
import { avancarFase, reiniciarSala } from "@/lib/sala";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request, { params }) {
  if (!(await ehAdmin())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { codigo } = await params;
  const body = await request.json().catch(() => ({}));

  const resultado = body?.acao === "reiniciar" ? await reiniciarSala(codigo) : await avancarFase(codigo);

  if (resultado.erro) {
    return NextResponse.json({ erro: resultado.erro }, { status: 400 });
  }
  return NextResponse.json({ ok: true, status: resultado.sala.status });
}
