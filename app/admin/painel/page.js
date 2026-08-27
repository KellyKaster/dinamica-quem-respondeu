"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const INTERVALO_POLLING_MS = 2000;
const CHAVE_SALA_LOCAL = "dinamica:admin:salaAtual";

const ROTULOS_FASE = {
  lobby: "Sala de espera",
  respondendo: "Respondendo",
  adivinhando: "Adivinhando",
  revelando: "Revelação",
  fim: "Partida encerrada",
};

export default function PainelAdminPage() {
  const router = useRouter();

  const [perguntas, setPerguntas] = useState(null);
  const [selecionadas, setSelecionadas] = useState(new Set());
  const [novoTexto, setNovoTexto] = useState("");
  const [erroGeral, setErroGeral] = useState("");

  const [salaCodigo, setSalaCodigo] = useState(null);
  const [salaEstado, setSalaEstado] = useState(null);
  const [criandoSala, setCriandoSala] = useState(false);
  const [avancando, setAvancando] = useState(false);
  const [erroSala, setErroSala] = useState("");

  const tratarNaoAutorizado = useCallback(() => {
    router.push("/admin");
  }, [router]);

  const carregarPerguntas = useCallback(async () => {
    const resposta = await fetch("/api/perguntas", { cache: "no-store" });
    if (resposta.status === 401) {
      tratarNaoAutorizado();
      return;
    }
    const dados = await resposta.json();
    setPerguntas(dados.perguntas);
  }, [tratarNaoAutorizado]);

  useEffect(() => {
    carregarPerguntas();
    const salvo = localStorage.getItem(CHAVE_SALA_LOCAL);
    if (salvo) setSalaCodigo(salvo);
  }, [carregarPerguntas]);

  // Polling do estado da sala ativa, pra acompanhar o andamento em tempo real.
  useEffect(() => {
    if (!salaCodigo) return undefined;
    let cancelado = false;

    async function buscar() {
      const resposta = await fetch(`/api/salas/${salaCodigo}`, { cache: "no-store" });
      if (resposta.status === 401) {
        tratarNaoAutorizado();
        return;
      }
      if (!resposta.ok) return;
      const dados = await resposta.json();
      if (!cancelado) setSalaEstado(dados);
    }

    buscar();
    const intervalo = setInterval(buscar, INTERVALO_POLLING_MS);
    return () => {
      cancelado = true;
      clearInterval(intervalo);
    };
  }, [salaCodigo, tratarNaoAutorizado]);

  function alternarSelecao(id) {
    setSelecionadas((atual) => {
      const nova = new Set(atual);
      if (nova.has(id)) nova.delete(id);
      else nova.add(id);
      return nova;
    });
  }

  async function adicionarPergunta() {
    if (!novoTexto.trim()) return;
    const resposta = await fetch("/api/perguntas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto: novoTexto }),
    });
    if (resposta.status === 401) return tratarNaoAutorizado();
    setNovoTexto("");
    carregarPerguntas();
  }

  async function alternarAtiva(pergunta) {
    const resposta = await fetch("/api/perguntas", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pergunta.id, ativa: !pergunta.ativa }),
    });
    if (resposta.status === 401) return tratarNaoAutorizado();
    carregarPerguntas();
  }

  async function removerPergunta(id) {
    const resposta = await fetch("/api/perguntas", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (resposta.status === 401) return tratarNaoAutorizado();
    setSelecionadas((atual) => {
      const nova = new Set(atual);
      nova.delete(id);
      return nova;
    });
    carregarPerguntas();
  }

  async function editarTexto(id, textoAtual) {
    const novo = window.prompt("Editar pergunta:", textoAtual);
    if (novo === null || !novo.trim() || novo.trim() === textoAtual) return;
    const resposta = await fetch("/api/perguntas", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, texto: novo.trim() }),
    });
    if (resposta.status === 401) return tratarNaoAutorizado();
    carregarPerguntas();
  }

  async function criarSala() {
    setErroGeral("");
    const listaSelecionada = (perguntas || []).filter((p) => selecionadas.has(p.id));
    if (listaSelecionada.length < 1) {
      setErroGeral("Selecione pelo menos 1 pergunta pra criar a sala.");
      return;
    }
    setCriandoSala(true);
    try {
      const resposta = await fetch("/api/salas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          perguntas: listaSelecionada.map((p) => ({ id: p.id, texto: p.texto })),
        }),
      });
      if (resposta.status === 401) return tratarNaoAutorizado();
      const dados = await resposta.json();
      if (!resposta.ok) {
        setErroGeral(dados.erro || "Não deu pra criar a sala.");
        setCriandoSala(false);
        return;
      }
      localStorage.setItem(CHAVE_SALA_LOCAL, dados.codigo);
      setSalaCodigo(dados.codigo);
      setSalaEstado(null);
    } finally {
      setCriandoSala(false);
    }
  }

  async function avancarFase(acao) {
    if (!salaCodigo) return;
    setAvancando(true);
    setErroSala("");
    try {
      const resposta = await fetch(`/api/salas/${salaCodigo}/avancar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(acao ? { acao } : {}),
      });
      if (resposta.status === 401) return tratarNaoAutorizado();
      const dados = await resposta.json();
      if (!resposta.ok) setErroSala(dados.erro || "Não deu pra avançar.");
    } finally {
      setAvancando(false);
    }
  }

  function encerrarAcompanhamento() {
    localStorage.removeItem(CHAVE_SALA_LOCAL);
    setSalaCodigo(null);
    setSalaEstado(null);
  }

  async function sair() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/");
  }

  if (perguntas === null) {
    return <main className="mt-10 text-center text-white/50">Carregando...</main>;
  }

  return (
    <main className="flex flex-col gap-6 mt-6 pb-16">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Painel do administrador</h1>
        <button className="text-sm text-white/40 underline" onClick={sair}>
          Sair
        </button>
      </div>

      {salaCodigo && (
        <SalaAtiva
          codigo={salaCodigo}
          estado={salaEstado}
          avancando={avancando}
          erro={erroSala}
          onAvancar={() => avancarFase()}
          onReiniciar={() => avancarFase("reiniciar")}
          onEncerrarAcompanhamento={encerrarAcompanhamento}
        />
      )}

      <section className="card flex flex-col gap-4">
        <div>
          <p className="font-semibold">Nova sala</p>
          <p className="text-white/50 text-sm mt-1">
            Marque as perguntas que vão entrar na partida (recomendado: 5 a 10) e crie a sala.
          </p>
        </div>
        <p className="text-sm text-white/60">{selecionadas.size} pergunta(s) selecionada(s)</p>
        {erroGeral && <p className="text-red-400 text-sm">{erroGeral}</p>}
        <button className="btn" onClick={criarSala} disabled={criandoSala}>
          {criandoSala ? "Criando..." : "Criar sala com as perguntas selecionadas"}
        </button>
      </section>

      <section className="card flex flex-col gap-4">
        <p className="font-semibold">Adicionar pergunta própria</p>
        <div className="flex gap-2">
          <input
            className="input"
            value={novoTexto}
            onChange={(e) => setNovoTexto(e.target.value)}
            placeholder="Digite uma nova pergunta..."
            maxLength={300}
          />
          <button className="btn-secundario" onClick={adicionarPergunta}>
            Adicionar
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <p className="font-semibold px-1">Banco de perguntas ({perguntas.length})</p>
        {perguntas.map((pergunta) => (
          <div key={pergunta.id} className="card flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1.5 w-4 h-4 accent-brand"
              checked={selecionadas.has(pergunta.id)}
              onChange={() => alternarSelecao(pergunta.id)}
              disabled={!pergunta.ativa}
            />
            <div className="flex-1">
              <p className={pergunta.ativa ? "" : "text-white/30 line-through"}>{pergunta.texto}</p>
              <div className="flex gap-3 mt-2 text-xs">
                <button className="text-brand-light underline" onClick={() => editarTexto(pergunta.id, pergunta.texto)}>
                  editar
                </button>
                <button className="text-white/50 underline" onClick={() => alternarAtiva(pergunta)}>
                  {pergunta.ativa ? "desativar" : "reativar"}
                </button>
                <button className="text-red-400 underline" onClick={() => removerPergunta(pergunta.id)}>
                  excluir
                </button>
              </div>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}

function SalaAtiva({ codigo, estado, avancando, erro, onAvancar, onReiniciar, onEncerrarAcompanhamento }) {
  const [mostrarRanking, setMostrarRanking] = useState(false);

  const rankingGeral = estado ? [...estado.jogadores].sort((a, b) => b.pontos - a.pontos) : [];

  return (
    <section className="card flex flex-col gap-4 border-brand/50">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white/50 text-sm">Sala ativa</p>
          <p className="text-3xl font-bold tracking-widest">{codigo}</p>
        </div>
        <span className="badge">{ROTULOS_FASE[estado?.status] || "Carregando..."}</span>
      </div>

      {estado && (
        <>
          <div className="text-sm text-white/70">
            {estado.status === "lobby" && `${estado.jogadores.length} jogador(es) na sala`}
            {estado.status === "respondendo" &&
              `Fase de respostas — ${estado.progressoRespostas.filter((j) => j.respondidas === estado.totalPerguntas).length}/${estado.totalJogadores} terminaram as ${estado.totalPerguntas} perguntas`}
            {estado.status === "adivinhando" &&
              `Pergunta ${estado.indiceAtual + 1}/${estado.totalPerguntas} — ${estado.quantosPalpitaram}/${estado.totalJogadores} palpitaram`}
            {estado.status === "revelando" && `Pergunta ${estado.indiceAtual + 1}/${estado.totalPerguntas} revelada`}
            {estado.status === "fim" && "Partida encerrada"}
          </div>

          {estado.perguntaAtual && (estado.status === "adivinhando" || estado.status === "revelando") && (
            <p className="italic text-white/60 text-sm">&ldquo;{estado.perguntaAtual}&rdquo;</p>
          )}

          {estado.status === "fim" && mostrarRanking ? (
            <div>
              <p className="text-sm text-white/50 mb-2">Ranking geral — quem mais acertou</p>
              <ul className="flex flex-col gap-1 text-sm">
                {rankingGeral.map((j) => {
                  // Empate = mesma posição: a posição de cada um é o índice
                  // do primeiro jogador com a mesma pontuação (o ranking já
                  // vem ordenado por pontos, então isso agrupa quem empatou).
                  const posicao = rankingGeral.findIndex((outro) => outro.pontos === j.pontos);
                  return (
                    <li key={j.id} className="flex justify-between">
                      <span>
                        {posicao === 0 && "🥇 "}
                        {posicao === 1 && "🥈 "}
                        {posicao === 2 && "🥉 "}
                        {j.nome}
                      </span>
                      <span className="text-white/50">
                        {j.pontos} {j.pontos === 1 ? "acerto" : "acertos"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {estado.status === "respondendo"
                ? estado.progressoRespostas.map((j) => (
                    <li key={j.id} className="flex justify-between">
                      <span>{j.nome}</span>
                      <span className={j.respondidas === estado.totalPerguntas ? "text-brand-light" : "text-white/50"}>
                        {j.respondidas}/{estado.totalPerguntas}
                      </span>
                    </li>
                  ))
                : estado.jogadores.map((j) => (
                    <li key={j.id} className="flex justify-between">
                      <span>{j.nome}</span>
                      <span className="text-white/50">{j.pontos} pts</span>
                    </li>
                  ))}
            </ul>
          )}

          {erro && <p className="text-red-400 text-sm font-medium">{erro}</p>}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-base-border">
            {estado.status !== "fim" && (
              <button className="btn" onClick={onAvancar} disabled={avancando}>
                {estado.status === "lobby" && "Iniciar partida"}
                {estado.status === "respondendo" && "Encerrar respostas e ir pra adivinhação"}
                {estado.status === "adivinhando" && "Revelar respostas"}
                {estado.status === "revelando" && "Próxima pergunta"}
              </button>
            )}
            {estado.status === "fim" && (
              <button className="btn-secundario" onClick={() => setMostrarRanking((v) => !v)}>
                {mostrarRanking ? "Ocultar ranking geral" : "Ver ranking geral"}
              </button>
            )}
            {estado.status === "fim" && (
              <button className="btn-secundario" onClick={onReiniciar} disabled={avancando}>
                Jogar de novo com essa sala
              </button>
            )}
            <a className="btn-secundario" href={`/api/salas/${codigo}/exportar`}>
              Exportar Excel
            </a>
            <button className="btn-perigo" onClick={onEncerrarAcompanhamento}>
              Parar de acompanhar
            </button>
          </div>
        </>
      )}
    </section>
  );
}
