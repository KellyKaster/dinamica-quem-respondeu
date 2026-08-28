import { NextResponse } from "next/server";
import { ehAdmin } from "@/lib/auth";
import { lerSala } from "@/lib/kv";
import { gerarPlanilhaSala } from "@/lib/exportar";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request, { params }) {
  if (!(await ehAdmin())) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  const { codigo } = await params;
  const sala = await lerSala(codigo);
  if (!sala) {
    return NextResponse.json({ erro: "Sala não encontrada." }, { status: 404 });
  }

  const buffer = gerarPlanilhaSala(sala);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="dinamica-sala-${codigo}.xlsx"`,
    },
  });
}
