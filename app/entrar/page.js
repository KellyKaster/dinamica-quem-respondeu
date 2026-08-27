"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function EntrarPage() {
  const router = useRouter();

  const [codigo, setCodigo] = useState("");
  const [nome, setNome] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar(evento) {
    evento.preventDefault();
    setErro("");

    const codigoLimpo = codigo.trim();
    const nomeLimpo = nome.trim();

    if (!codigoLimpo || !nomeLimpo) {
      setErro("Preencha o código da sala e o seu nome.");
      return;
    }

    setCarregando(true);
    try {
      const resposta = await fetch(`/api/salas/${codigoLimpo}/entrar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nomeLimpo }),
      });
      const dados = await resposta.json();

      if (!resposta.ok) {
        setErro(dados.erro || "Não deu pra entrar na sala.");
        setCarregando(false);
        return;
      }

      localStorage.setItem(
        `dinamica:${codigoLimpo}`,
        JSON.stringify({ jogadorId: dados.jogadorId, nome: nomeLimpo })
      );
      router.push(`/sala/${codigoLimpo}`);
    } catch (err) {
      setErro("Não deu pra conectar. Confira sua internet e tente de novo.");
      setCarregando(false);
    }
  }

  return (
    <main className="flex flex-col gap-6 mt-10">
      <div>
        <h1 className="text-2xl font-bold">Entrar na sala</h1>
        <p className="text-white/60 mt-1">
          Peça o código de 4 dígitos pra quem está organizando a dinâmica.
        </p>
      </div>

      <form onSubmit={entrar} className="card flex flex-col gap-4">
        <div>
          <label className="text-sm text-white/60 mb-1 block">Código da sala</label>
          <input
            className="input text-center text-2xl tracking-[0.3em]"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="0000"
            inputMode="numeric"
          />
        </div>

        <div>
          <label className="text-sm text-white/60 mb-1 block">Seu nome</label>
          <input
            className="input"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Como os outros vão te reconhecer"
            maxLength={40}
          />
          <p className="text-xs text-white/40 mt-1">
            Se você cair da partida, é só voltar aqui e digitar esse mesmo nome de novo.
          </p>
        </div>

        {erro && <p className="text-red-400 text-sm">{erro}</p>}

        <button type="submit" className="btn" disabled={carregando}>
          {carregando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
