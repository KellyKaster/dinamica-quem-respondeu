import { NextResponse } from "next/server";
import { lerSala } from "@/lib/kv";
import { ehAdmin } from "@/lib/auth";
import { estadoParaJogador, estadoParaAdmin } from "@/lib/sala";

// Nunca deixa o Next.js cachear essa rota nem as buscas que ela faz no
// banco — sem isso, em produção, o polling às vezes recebia respostas
// "velhas" (de antes da última escrita), o que causava bugs como
// jogadores "sumindo" da sala mesmo depois de terem entrado direitinho.
export const dynamic = "force-dynamic";
export const revalidate = 0;

// Rota consultada em polling pelas telas (jogador ou admin) pra saber o
// estado atual da sala. Cada tipo de visitante recebe uma "fatia" diferente
// dos dados — jogador nunca vê quem escreveu o quê antes da revelação.
export async function GET(request, { params }) {
  const { codigo } = await params;
  const sala = await lerSala(codigo);
  if (!sala) {
    return NextResponse.json({ erro: "Sala não encontrada." }, { status: 404 });
  }

  if (await ehAdmin()) {
    return NextResponse.json(estadoParaAdmin(sala));
  }

  const { searchParams } = new URL(request.url);
  const jogadorId = searchParams.get("jogador");
  if (!jogadorId || !sala.jogadores.find((j) => j.id === jogadorId)) {
    return NextResponse.json({ erro: "Jogador não encontrado nessa sala." }, { status: 403 });
  }

  return NextResponse.json(estadoParaJogador(sala, jogadorId));
}
