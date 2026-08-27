"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const INTERVALO_POLLING_MS = 2000;

function usePerfilLocal(codigo) {
  const [perfil, setPerfil] = useState(null);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    try {
      const bruto = localStorage.getItem(`dinamica:${codigo}`);
      setPerfil(bruto ? JSON.parse(bruto) : null);
    } catch {
      setPerfil(null);
    }
    setCarregado(true);
  }, [codigo]);

  function salvar(novoPerfil) {
    localStorage.setItem(`dinamica:${codigo}`, JSON.stringify(novoPerfil));
    setPerfil(novoPerfil);
  }

  return { perfil, carregado, salvar };
}

export default function SalaPage() {
  const { codigo } = useParams();
  const router = useRouter();
  const { perfil, carregado, salvar } = usePerfilLocal(codigo);

  const [estado, setEstado] = useState(null);
  const [erroCarregamento, setErroCarregamento] = useState("");

  useEffect(() => {
    if (!carregado || !perfil?.jogadorId) return undefined;

    let cancelado = false;

    async function buscar() {
      try {
        const resposta = await fetch(`/api/salas/${codigo}?jogador=${perfil.jogadorId}`, {
          cache: "no-store",
        });
        const dados = await resposta.json();
        if (cancelado) return;
        if (!resposta.ok) {
          setErroCarregamento(dados.erro || "Erro ao carregar a sala.");
          return;
        }
        setErroCarregamento("");
        setEstado(dados);
      } catch {
        if (!cancelado) setErroCarregamento("Sem conexão com o servidor.");
      }
    }

    buscar();
    const intervalo = setInterval(buscar, INTERVALO_POLLING_MS);
    return () => {
      cancelado = true;
      clearInterval(intervalo);
    };
  }, [carregado, perfil, codigo]);

  if (!carregado) return null;

  if (!perfil?.jogadorId) {
    return <FormularioReconexao codigo={codigo} onEntrar={salvar} />;
  }

  if (erroCarregamento) {
    return (
      <main className="mt-10 flex flex-col gap-4 items-center text-center">
        <p className="text-red-400">{erroCarregamento}</p>
        <button className="btn-secundario" onClick={() => router.push("/entrar")}>
          Voltar
        </button>
      </main>
    );
  }

  if (!estado) {
    return (
      <main className="mt-10 text-center text-white/50">
        Carregando sala {codigo}...
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-5 mt-6">
      <Cabecalho codigo={codigo} estado={estado} meuNome={perfil.nome} />

      {estado.status === "lobby" && <TelaLobby estado={estado} />}
      {estado.status === "respondendo" && (
        <TelaResponder codigo={codigo} jogadorId={perfil.jogadorId} estado={estado} />
      )}
      {estado.status === "adivinhando" && (
        <TelaAdivinhar codigo={codigo} jogadorId={perfil.jogadorId} estado={estado} />
      )}
      {estado.status === "revelando" && <TelaRevelacao estado={estado} />}
      {estado.status === "fim" && <TelaFim estado={estado} meuNome={perfil.nome} />}
    </main>
  );
}

function FormularioReconexao({ codigo, onEntrar }) {
  const [nome, setNome] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar(evento) {
    evento.preventDefault();
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErro("Digite seu nome.");
      return;
    }
    setCarregando(true);
    setErro("");
    try {
      const resposta = await fetch(`/api/salas/${codigo}/entrar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nomeLimpo }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        setErro(dados.erro || "Não deu pra entrar.");
        setCarregando(false);
        return;
      }
      onEntrar({ jogadorId: dados.jogadorId, nome: nomeLimpo });
    } catch {
      setErro("Sem conexão. Tente de novo.");
      setCarregando(false);
    }
  }

  return (
    <main className="flex flex-col gap-6 mt-10">
      <div>
        <h1 className="text-2xl font-bold">Entrar na sala {codigo}</h1>
        <p className="text-white/60 mt-1">
          Digite o mesmo nome de antes pra continuar de onde parou, ou um nome novo pra entrar
          pela primeira vez.
        </p>
      </div>
      <form onSubmit={entrar} className="card flex flex-col gap-4">
        <input
          className="input"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Seu nome"
          maxLength={40}
        />
        {erro && <p className="text-red-400 text-sm">{erro}</p>}
        <button type="submit" className="btn" disabled={carregando}>
          {carregando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}

function Cabecalho({ codigo, estado, meuNome }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs text-white/40">Sala {codigo}</p>
        <p className="font-semibold">Olá, {meuNome} 👋</p>
      </div>
      {estado.status === "adivinhando" || estado.status === "revelando" ? (
        <span className="badge">
          Pergunta {estado.indiceAtual + 1}/{estado.totalPerguntas}
        </span>
      ) : null}
    </div>
  );
}

function ListaJogadores({ jogadores, titulo }) {
  return (
    <div className="card">
      <p className="text-sm text-white/50 mb-3">{titulo}</p>
      <ul className="flex flex-col gap-2">
        {jogadores.map((j) => (
          <li key={j.id} className="flex justify-between text-sm">
            <span>{j.nome}</span>
            <span className="text-white/50">{j.pontos} pts</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TelaLobby({ estado }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="card text-center">
        <p className="text-lg font-semibold">Aguardando o início 🎬</p>
        <p className="text-white/50 text-sm mt-1">
          Assim que o administrador começar a partida, essa tela atualiza sozinha.
        </p>
      </div>
      <ListaJogadores jogadores={estado.jogadores} titulo={`Já entraram (${estado.jogadores.length})`} />
    </div>
  );
}

// Fase de respostas: cada jogador vai passando pelas perguntas uma de cada
// vez, no seu próprio ritmo, até responder todas. Ninguém depende de
// ninguém aqui — só quando TODO MUNDO terminar tudo é que o administrador
// consegue abrir a fase de adivinhação.
function TelaResponder({ codigo, jogadorId, estado }) {
  const [pendentes, setPendentes] = useState({});
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const respondidasView = useMemo(
    () => ({ ...estado.minhasRespostas, ...pendentes }),
    [estado.minhasRespostas, pendentes]
  );

  const proxima = estado.perguntas.find((p) => !respondidasView[p.id]);
  const totalRespondidas = estado.perguntas.filter((p) => respondidasView[p.id]).length;

  useEffect(() => {
    setTexto("");
    setErro("");
  }, [proxima?.id]);

  async function enviar(evento) {
    evento.preventDefault();
    if (!texto.trim()) {
      setErro("Escreva uma resposta antes de enviar.");
      return;
    }
    setEnviando(true);
    setErro("");
    try {
      const resposta = await fetch(`/api/salas/${codigo}/responder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jogadorId, perguntaId: proxima.id, texto }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        setErro(dados.erro || "Não deu pra enviar.");
        setEnviando(false);
        return;
      }
      // Atualização otimista: avança pra próxima pergunta na hora, sem
      // esperar o próximo polling.
      setPendentes((atual) => ({ ...atual, [proxima.id]: texto.trim() }));
    } catch {
      setErro("Sem conexão. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  if (!proxima) {
    return (
      <div className="card flex flex-col gap-4">
        <p className="text-lg font-semibold text-center">Você respondeu tudo! ✅</p>
        <p className="text-white/50 text-sm text-center">Aguardando os outros terminarem...</p>
        <ul className="flex flex-col gap-2 mt-2 border-t border-base-border pt-3">
          {estado.progresso.map((j) => (
            <li key={j.id} className="flex justify-between text-sm">
              <span>{j.nome}</span>
              <span className="text-white/50">
                {j.respondidas}/{estado.totalPerguntas}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const indice = estado.perguntas.findIndex((p) => p.id === proxima.id);

  return (
    <form onSubmit={enviar} className="card flex flex-col gap-4">
      <div>
        <p className="text-xs text-white/40">
          Pergunta {indice + 1} de {estado.perguntas.length}
        </p>
        <p className="text-lg font-semibold mt-1">{proxima.texto}</p>
      </div>
      <textarea
        className="input min-h-[100px]"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Escreva sua resposta..."
        maxLength={300}
        autoFocus
      />
      {erro && <p className="text-red-400 text-sm">{erro}</p>}
      <button type="submit" className="btn" disabled={enviando}>
        {enviando
          ? "Enviando..."
          : indice + 1 === estado.perguntas.length
            ? "Enviar (última!)"
            : "Enviar e ir pra próxima"}
      </button>
      <p className="text-xs text-white/40 text-center">
        {totalRespondidas}/{estado.perguntas.length} respondidas
      </p>
    </form>
  );
}

// Fase de adivinhação: as respostas da pergunta atual aparecem como cards
// embaralhados, e cada jogador escolhe no canto de cada card quem ele acha
// que escreveu aquilo.
function TelaAdivinhar({ codigo, jogadorId, estado }) {
  const slotsParaAdivinhar = useMemo(
    () => (estado.respostasEmbaralhadas || []).filter((r) => !r.minha),
    [estado.respostasEmbaralhadas]
  );

  const [palpites, setPalpites] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  function escolher(slot, valorJogadorId) {
    setPalpites((atual) => ({ ...atual, [slot]: valorJogadorId }));
  }

  async function enviar() {
    const faltando = slotsParaAdivinhar.some((r) => !palpites[r.slot]);
    if (faltando) {
      setErro("Escolha um palpite para cada card antes de enviar.");
      return;
    }
    setEnviando(true);
    setErro("");
    try {
      const resposta = await fetch(`/api/salas/${codigo}/palpitar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jogadorId, palpites }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        setErro(dados.erro || "Não deu pra enviar.");
        setEnviando(false);
      }
    } catch {
      setErro("Sem conexão. Tente de novo.");
      setEnviando(false);
    }
  }

  if (estado.jaPalpitou) {
    return (
      <div className="card text-center">
        <p className="text-lg font-semibold">Palpites enviados ✅</p>
        <p className="text-white/40 text-sm mt-2">
          Aguardando os outros... ({estado.quantosPalpitaram}/{estado.jogadores.length})
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="card">
        <p className="text-xs text-white/40">Pergunta {estado.numeroPergunta}</p>
        <p className="text-lg font-semibold mt-1">{estado.pergunta}</p>
        <p className="text-white/50 text-sm mt-2">Quem escreveu cada resposta abaixo?</p>
      </div>

      {estado.respostasEmbaralhadas
        .filter((r) => r.minha)
        .map((r) => (
          <div key={r.slot} className="card border-brand/40">
            <p className="text-xs text-brand-light">Essa é a sua resposta</p>
            <p className="mt-1 italic">&ldquo;{r.texto}&rdquo;</p>
          </div>
        ))}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {slotsParaAdivinhar.map((r) => (
          <div key={r.slot} className="card flex flex-col gap-3">
            <div className="flex justify-end">
              <select
                className="input !w-auto !py-1.5 !px-2 text-xs"
                value={palpites[r.slot] || ""}
                onChange={(e) => escolher(r.slot, e.target.value)}
              >
                <option value="" disabled>
                  Quem?
                </option>
                {estado.jogadores
                  .filter((j) => j.id !== jogadorId)
                  .map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nome}
                    </option>
                  ))}
              </select>
            </div>
            <p className="italic flex-1">&ldquo;{r.texto}&rdquo;</p>
          </div>
        ))}
      </div>

      {erro && <p className="text-red-400 text-sm">{erro}</p>}
      <button className="btn" onClick={enviar} disabled={enviando}>
        {enviando ? "Enviando..." : "Confirmar palpites"}
      </button>
    </div>
  );
}

function TelaRevelacao({ estado }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="card">
        <p className="text-xs text-white/40">Pergunta {estado.numeroPergunta}</p>
        <p className="text-lg font-semibold mt-1">{estado.pergunta}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {estado.revelacao.map((item) => (
          <div key={item.autorId} className={`card flex flex-col gap-2 ${item.minha ? "border-brand/40" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <p className="italic flex-1">&ldquo;{item.texto}&rdquo;</p>
              {item.meuPalpiteCorreto === true && (
                <span className="text-green-400 text-lg leading-none shrink-0" title="Você acertou">
                  ✓
                </span>
              )}
              {item.meuPalpiteCorreto === false && (
                <span className="text-red-400 text-lg leading-none shrink-0" title="Você errou">
                  ✗
                </span>
              )}
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="font-semibold text-brand-light">{item.autor}</span>
              <span className="text-white/40 text-sm">
                {item.acertaramVoce === 0
                  ? "ninguém te acertou"
                  : `${item.acertaramVoce} ${item.acertaramVoce === 1 ? "pessoa te acertou" : "pessoas te acertaram"}`}
              </span>
            </div>
            {item.minha && (
              <div className="flex gap-2 flex-wrap">
                <span className="badge self-start">sua resposta</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card text-center text-white/50 text-sm">
        Aguardando o administrador avançar para a próxima pergunta...
      </div>
    </div>
  );
}

function TelaFim({ estado, meuNome }) {
  const ranking = estado.rankingFinal || [];
  return (
    <div className="flex flex-col gap-4">
      <div className="card text-center">
        <p className="text-2xl font-bold">Fim de jogo! 🎉</p>
        <p className="text-white/50 text-sm mt-1">Valeu por jogar, {meuNome}.</p>
      </div>

      <div className="card">
        <p className="text-sm text-white/50 mb-3">Ranking geral — quem mais acertou</p>
        <ul className="flex flex-col gap-2">
          {ranking.map((j) => {
            // Empate = mesma posição: a posição de cada um é o índice do
            // primeiro jogador com a mesma pontuação (ranking já vem
            // ordenado por pontos, então isso agrupa quem empatou).
            const posicao = ranking.findIndex((outro) => outro.pontos === j.pontos);
            return (
              <li key={j.id} className="flex items-center justify-between text-sm">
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
    </div>
  );
}
