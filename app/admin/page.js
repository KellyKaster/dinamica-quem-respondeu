"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar(evento) {
    evento.preventDefault();
    setCarregando(true);
    setErro("");
    try {
      const resposta = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senha }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        setErro(dados.erro || "Senha incorreta.");
        setCarregando(false);
        return;
      }
      router.push("/admin/painel");
    } catch {
      setErro("Sem conexão. Tente de novo.");
      setCarregando(false);
    }
  }

  return (
    <main className="flex flex-col gap-6 mt-10">
      <div>
        <h1 className="text-2xl font-bold">Área do administrador</h1>
        <p className="text-white/60 mt-1">Gerencie as perguntas e controle a partida.</p>
      </div>
      <form onSubmit={entrar} className="card flex flex-col gap-4">
        <input
          className="input"
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="Senha de administrador"
        />
        {erro && <p className="text-red-400 text-sm">{erro}</p>}
        <button type="submit" className="btn" disabled={carregando}>
          {carregando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
