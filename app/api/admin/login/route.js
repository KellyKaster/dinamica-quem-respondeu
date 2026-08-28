import { NextResponse } from "next/server";
import { senhaEstaCorreta, criarSessaoAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request) {
  const { senha } = await request.json();

  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      { erro: "ADMIN_PASSWORD não foi configurada nas variáveis de ambiente do projeto." },
      { status: 500 }
    );
  }

  if (!senhaEstaCorreta(senha)) {
    return NextResponse.json({ erro: "Senha incorreta." }, { status: 401 });
  }

  await criarSessaoAdmin();
  return NextResponse.json({ ok: true });
}
