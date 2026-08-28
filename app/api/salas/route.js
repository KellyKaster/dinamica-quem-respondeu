import { NextResponse } from "next/server";
import { ehAdmin } from "@/lib/auth";
import { criarSala } from "@/lib/sala";

// Nunca deixa o Next.js cachear essa rota nem as buscas que ela faz no
// banco — sem isso, em produção, o painel às vezes recebia respostas
// "velhas" (de antes da última escrita), o que causava bugs como
// jogadores "sumindo" da sala mesmo depois de terem entrado direitinho.
export const dynamic = "force-dynamic";
export const revalidate = 0;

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
