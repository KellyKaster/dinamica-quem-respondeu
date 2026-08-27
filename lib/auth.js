import { cookies } from "next/headers";
import crypto from "crypto";

const NOME_COOKIE = "dinamica_admin";

function assinar(senha) {
  const segredo = process.env.ADMIN_PASSWORD || "";
  return crypto.createHash("sha256").update(segredo + "::dinamica-salt").digest("hex");
}

export function senhaEstaCorreta(senhaDigitada) {
  const esperado = process.env.ADMIN_PASSWORD;
  if (!esperado) return false;
  return senhaDigitada === esperado;
}

export function tokenDeSessao() {
  return assinar(process.env.ADMIN_PASSWORD || "");
}

export async function criarSessaoAdmin() {
  const jar = await cookies();
  jar.set(NOME_COOKIE, tokenDeSessao(), {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 dias
  });
}

export async function encerrarSessaoAdmin() {
  const jar = await cookies();
  jar.delete(NOME_COOKIE);
}

export async function ehAdmin() {
  const jar = await cookies();
  const valor = jar.get(NOME_COOKIE)?.value;
  if (!valor || !process.env.ADMIN_PASSWORD) return false;
  return valor === tokenDeSessao();
}
