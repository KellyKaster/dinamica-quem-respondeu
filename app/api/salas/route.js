import { NextResponse } from "next/server";
import { ehAdmin } from "@/lib/auth";
import { criarSala } from "@/lib/sala";

export async function POST(request) {
  if (!(await ehAdmin())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { perguntas } = await request.json();
  if (!Array.isArray(perguntas) || perguntas.length === 0) {
    return NextResponse.json({ erro: "Selecione pelo menos 1 pergunta." }, { status: 400 });
  }

  try {
    const sala = await criarSala(perguntas);
    return NextResponse.json({ codigo: sala.codigo });
  } catch (erro) {
    return NextResponse.json({ erro: erro.message }, { status: 400 });
  }
}
