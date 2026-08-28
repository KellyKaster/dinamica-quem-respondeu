import { NextResponse } from "next/server";
import { ehAdmin } from "@/lib/auth";
import { obterBancoPerguntas, adicionarPergunta, editarPergunta, removerPergunta } from "@/lib/perguntas";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  if (!(await ehAdmin())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }
  const banco = await obterBancoPerguntas();
  return NextResponse.json({ perguntas: banco });
}

export async function POST(request) {
  if (!(await ehAdmin())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }
  const { texto } = await request.json();
  if (!texto || !texto.trim()) {
    return NextResponse.json({ erro: "Digite o texto da pergunta." }, { status: 400 });
  }
  const nova = await adicionarPergunta(texto);
  return NextResponse.json({ pergunta: nova });
}

export async function PUT(request) {
  if (!(await ehAdmin())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }
  const { id, texto, ativa } = await request.json();
  if (!id) return NextResponse.json({ erro: "id é obrigatório." }, { status: 400 });

  const dados = {};
  if (typeof texto === "string") dados.texto = texto.trim();
  if (typeof ativa === "boolean") dados.ativa = ativa;

  const atualizada = await editarPergunta(id, dados);
  if (!atualizada) return NextResponse.json({ erro: "Pergunta não encontrada." }, { status: 404 });
  return NextResponse.json({ pergunta: atualizada });
}

export async function DELETE(request) {
  if (!(await ehAdmin())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }
  const { id } = await request.json();
  if (!id) return NextResponse.json({ erro: "id é obrigatório." }, { status: 400 });
  const restante = await removerPergunta(id);
  return NextResponse.json({ perguntas: restante });
}
