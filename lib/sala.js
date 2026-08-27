import { lerSala, salvarSala } from "./kv";
import { gerarCodigoSala, slugificarNome } from "./id";

// ---------------------------------------------------------------------
// Este arquivo concentra toda a "regra do jogo". O fluxo tem duas etapas
// bem separadas:
//
// 1) "respondendo": TODOS os jogadores respondem TODAS as perguntas, cada
//    um no seu próprio ritmo (uma pergunta de cada vez, na tela dele). Só
//    quando todo mundo terminou tudo é que o admin consegue avançar.
//
// 2) "adivinhando" / "revelando", pergunta por pergunta: o admin conduz —
//    abre a adivinhação da pergunta 1 (cards embaralhados), encerra e
//    revela quem acertou, avança pra próxima pergunta, e assim por diante
//    até a última.
// ---------------------------------------------------------------------

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function nomeDoJogador(sala, jogadorId) {
  const jogador = sala.jogadores.find((j) => j.id === jogadorId);
  return jogador ? jogador.nome : "(saiu da sala)";
}

function jogadorRespondeuTudo(sala, jogadorId) {
  return sala.perguntas.every((pergunta) => Boolean(sala.respostas[pergunta.id]?.[jogadorId]));
}

function todosResponderamTudo(sala) {
  return sala.jogadores.every((jogador) => jogadorRespondeuTudo(sala, jogador.id));
}

// Gera (ou regenera) o embaralhamento das respostas de uma pergunta, na
// hora em que a adivinhação daquela pergunta começa.
function iniciarAdivinhacaoPergunta(sala, indice) {
  const pergunta = sala.perguntas[indice];
  const autores = Object.keys(sala.respostas[pergunta.id] || {});
  sala.embaralhos[pergunta.id] = embaralhar(autores);
}

export async function criarSala(perguntasEscolhidas) {
  if (!perguntasEscolhidas || perguntasEscolhidas.length < 1) {
    throw new Error("Escolha pelo menos 1 pergunta para criar a sala.");
  }

  let codigo;
  do {
    codigo = gerarCodigoSala();
    // eslint-disable-next-line no-await-in-loop
  } while (await lerSala(codigo));

  const sala = {
    codigo,
    criadaEm: Date.now(),
    status: "lobby",
    perguntas: perguntasEscolhidas.map((p) => ({ id: p.id, texto: p.texto })),
    indiceAtual: 0,
    jogadores: [],
    respostas: {},
    palpites: {},
    embaralhos: {},
    resultados: {},
  };

  await salvarSala(sala);
  return sala;
}

export async function entrarNaSala(codigo, nomeDigitado) {
  const sala = await lerSala(codigo);
  if (!sala) return { erro: "Sala não encontrada. Confira o código." };

  const nome = nomeDigitado.trim();
  if (!nome) return { erro: "Digite um nome." };

  const jogadorId = slugificarNome(nome);
  if (!jogadorId) return { erro: "Digite um nome válido." };

  const existente = sala.jogadores.find((j) => j.id === jogadorId);
  if (existente) {
    // Reentrando (ex: caiu a internet) — reconecta na mesma vaga, em
    // qualquer fase do jogo, sem perder pontos nem respostas já dadas.
    return { sala, jogadorId };
  }

  if (sala.status !== "lobby") {
    return {
      erro: "Essa partida já começou e você ainda não estava nela. Peça pro administrador incluir você numa próxima sala.",
    };
  }

  sala.jogadores.push({ id: jogadorId, nome, pontos: 0, entrouEm: Date.now() });
  await salvarSala(sala);
  return { sala, jogadorId };
}

export async function submeterResposta(codigo, jogadorId, perguntaId, texto) {
  const sala = await lerSala(codigo);
  if (!sala) return { erro: "Sala não encontrada." };
  if (sala.status !== "respondendo") return { erro: "Não é hora de responder agora." };
  if (!sala.jogadores.find((j) => j.id === jogadorId)) {
    return { erro: "Você não está nessa sala." };
  }
  if (!sala.perguntas.find((p) => p.id === perguntaId)) {
    return { erro: "Pergunta inválida." };
  }

  const respostaLimpa = (texto || "").trim();
  if (!respostaLimpa) return { erro: "Escreva uma resposta." };

  if (!sala.respostas[perguntaId]) sala.respostas[perguntaId] = {};
  sala.respostas[perguntaId][jogadorId] = respostaLimpa;

  await salvarSala(sala);
  return { sala };
}

export async function submeterPalpites(codigo, jogadorId, palpitesPorSlot) {
  const sala = await lerSala(codigo);
  if (!sala) return { erro: "Sala não encontrada." };
  if (sala.status !== "adivinhando") return { erro: "Não é hora de palpitar agora." };
  if (!sala.jogadores.find((j) => j.id === jogadorId)) {
    return { erro: "Você não está nessa sala." };
  }

  const perguntaAtual = sala.perguntas[sala.indiceAtual];
  const ordem = sala.embaralhos[perguntaAtual.id] || [];

  const idsValidos = new Set(sala.jogadores.map((j) => j.id));
  const palpitesNormalizados = {};

  Object.entries(palpitesPorSlot || {}).forEach(([slotStr, chuteId]) => {
    const slot = Number(slotStr);
    const autorId = ordem[slot];
    if (!autorId) return; // slot inválido, ignora
    if (autorId === jogadorId) return; // não precisa (nem deve) palpitar na própria resposta
    if (!idsValidos.has(chuteId)) return; // chute pra alguém que não existe, ignora
    palpitesNormalizados[autorId] = chuteId;
  });

  if (!sala.palpites[perguntaAtual.id]) sala.palpites[perguntaAtual.id] = {};
  sala.palpites[perguntaAtual.id][jogadorId] = palpitesNormalizados;

  await salvarSala(sala);
  return { sala };
}

function calcularResultadoPergunta(sala, perguntaId) {
  const respostasPergunta = sala.respostas[perguntaId] || {};
  const palpitesPergunta = sala.palpites[perguntaId] || {};

  // pontosGanhos = quantos palpites certos cada jogador deu nesta pergunta.
  // Regra simples e direta: 1 acerto = 1 ponto, sem bônus escondido.
  const pontosGanhos = {};
  // acertosPorAutor = quantas pessoas descobriram CADA autor nesta
  // pergunta — usado só pra exibir na revelação ("2 pessoas te acertaram",
  // "ninguém te acertou"), não afeta a pontuação de ninguém.
  const acertosPorAutor = {};
  Object.keys(respostasPergunta).forEach((autorId) => {
    acertosPorAutor[autorId] = 0;
  });

  Object.entries(palpitesPergunta).forEach(([guesserId, chutes]) => {
    Object.entries(chutes).forEach(([autorId, chuteId]) => {
      if (chuteId === autorId) {
        pontosGanhos[guesserId] = (pontosGanhos[guesserId] || 0) + 1;
        acertosPorAutor[autorId] = (acertosPorAutor[autorId] || 0) + 1;
      }
    });
  });

  const ninguemAdivinhou = Object.keys(respostasPergunta).filter(
    (autorId) => (acertosPorAutor[autorId] || 0) === 0
  );

  return { pontosGanhos, acertosPorAutor, ninguemAdivinhou };
}

export async function avancarFase(codigo) {
  const sala = await lerSala(codigo);
  if (!sala) return { erro: "Sala não encontrada." };

  if (sala.status === "lobby") {
    if (sala.jogadores.length < 2) {
      return { erro: "Precisa de pelo menos 2 jogadores na sala pra começar." };
    }
    sala.status = "respondendo";
    sala.indiceAtual = 0;
  } else if (sala.status === "respondendo") {
    if (!todosResponderamTudo(sala)) {
      const faltando = sala.jogadores.filter((j) => !jogadorRespondeuTudo(sala, j.id));
      return {
        erro: `Ainda falta responder tudo: ${faltando.map((j) => j.nome).join(", ")}.`,
      };
    }
    sala.indiceAtual = 0;
    iniciarAdivinhacaoPergunta(sala, sala.indiceAtual);
    sala.status = "adivinhando";
  } else if (sala.status === "adivinhando") {
    const perguntaAtual = sala.perguntas[sala.indiceAtual];
    const resultado = calcularResultadoPergunta(sala, perguntaAtual.id);
    sala.resultados[perguntaAtual.id] = resultado;
    Object.entries(resultado.pontosGanhos).forEach(([jogadorId, pontos]) => {
      const jogador = sala.jogadores.find((j) => j.id === jogadorId);
      if (jogador) jogador.pontos += pontos;
    });
    sala.status = "revelando";
  } else if (sala.status === "revelando") {
    if (sala.indiceAtual + 1 < sala.perguntas.length) {
      sala.indiceAtual += 1;
      iniciarAdivinhacaoPergunta(sala, sala.indiceAtual);
      sala.status = "adivinhando";
    } else {
      sala.status = "fim";
    }
  } else {
    return { erro: "Essa partida já terminou." };
  }

  await salvarSala(sala);
  return { sala };
}

export async function reiniciarSala(codigo) {
  const sala = await lerSala(codigo);
  if (!sala) return { erro: "Sala não encontrada." };
  sala.status = "lobby";
  sala.indiceAtual = 0;
  sala.respostas = {};
  sala.palpites = {};
  sala.embaralhos = {};
  sala.resultados = {};
  sala.jogadores.forEach((j) => {
    j.pontos = 0;
  });
  await salvarSala(sala);
  return { sala };
}

// ---------------------------------------------------------------------
// Visões da sala: o que cada tipo de usuário pode ver.
// ---------------------------------------------------------------------

export function estadoParaJogador(sala, jogadorId) {
  const base = {
    codigo: sala.codigo,
    status: sala.status,
    jogadores: sala.jogadores.map((j) => ({ id: j.id, nome: j.nome, pontos: j.pontos })),
    indiceAtual: sala.indiceAtual,
    totalPerguntas: sala.perguntas.length,
  };

  if (sala.status === "lobby") {
    return base;
  }

  if (sala.status === "fim") {
    // Ranking geral: cada acerto vale 1 ponto, então ordenar por pontos JÁ
    // é ordenar por quem mais acertou quem escreveu o quê.
    base.rankingFinal = [...sala.jogadores]
      .map((j) => ({ id: j.id, nome: j.nome, pontos: j.pontos }))
      .sort((a, b) => b.pontos - a.pontos);
    return base;
  }

  if (sala.status === "respondendo") {
    base.perguntas = sala.perguntas.map((p) => ({ id: p.id, texto: p.texto }));
    base.minhasRespostas = {};
    sala.perguntas.forEach((p) => {
      const texto = sala.respostas[p.id]?.[jogadorId];
      if (texto) base.minhasRespostas[p.id] = texto;
    });
    base.progresso = sala.jogadores.map((j) => ({
      id: j.id,
      nome: j.nome,
      respondidas: sala.perguntas.filter((p) => Boolean(sala.respostas[p.id]?.[j.id])).length,
    }));
    return base;
  }

  // adivinhando / revelando: sempre giram em torno da pergunta atual
  // (sala.indiceAtual), que o admin controla.
  const perguntaAtual = sala.perguntas[sala.indiceAtual];
  base.pergunta = perguntaAtual.texto;
  base.numeroPergunta = sala.indiceAtual + 1;

  if (sala.status === "adivinhando") {
    const ordem = sala.embaralhos[perguntaAtual.id] || [];
    const respostasPergunta = sala.respostas[perguntaAtual.id] || {};
    base.respostasEmbaralhadas = ordem.map((autorId, indice) => ({
      slot: indice,
      texto: respostasPergunta[autorId],
      minha: autorId === jogadorId,
    }));
    const palpitesPergunta = sala.palpites[perguntaAtual.id] || {};
    base.jaPalpitou = Boolean(palpitesPergunta[jogadorId]);
    base.quantosPalpitaram = Object.keys(palpitesPergunta).length;
  }

  if (sala.status === "revelando") {
    const ordem = sala.embaralhos[perguntaAtual.id] || [];
    const respostasPergunta = sala.respostas[perguntaAtual.id] || {};
    const resultado = sala.resultados[perguntaAtual.id] || { acertosPorAutor: {}, ninguemAdivinhou: [] };
    const meusPalpites = (sala.palpites[perguntaAtual.id] || {})[jogadorId] || {};
    base.revelacao = ordem.map((autorId) => {
      const minha = autorId === jogadorId;
      return {
        autorId,
        autor: nomeDoJogador(sala, autorId),
        texto: respostasPergunta[autorId],
        ninguemAcertou: resultado.ninguemAdivinhou.includes(autorId),
        // Quantas pessoas descobriram que essa resposta era do autorId —
        // é uma curiosidade da revelação, não pontua ninguém.
        acertaramVoce: resultado.acertosPorAutor[autorId] || 0,
        minha,
        // true/false = acertei ou errei esse palpite; null = era a minha
        // própria resposta, não fazia sentido eu palpitar nela.
        meuPalpiteCorreto: minha ? null : meusPalpites[autorId] === autorId,
      };
    });
    base.ehUltimaPergunta = sala.indiceAtual + 1 >= sala.perguntas.length;
  }

  return base;
}

export function estadoParaAdmin(sala) {
  const perguntaAtual = sala.perguntas[sala.indiceAtual];
  const palpitesPerguntaAtual = perguntaAtual ? sala.palpites[perguntaAtual.id] || {} : {};

  const progressoRespostas = sala.jogadores.map((j) => ({
    id: j.id,
    nome: j.nome,
    respondidas: sala.perguntas.filter((p) => Boolean(sala.respostas[p.id]?.[j.id])).length,
  }));

  return {
    codigo: sala.codigo,
    status: sala.status,
    indiceAtual: sala.indiceAtual,
    totalPerguntas: sala.perguntas.length,
    perguntaAtual: perguntaAtual ? perguntaAtual.texto : null,
    jogadores: sala.jogadores.map((j) => ({ id: j.id, nome: j.nome, pontos: j.pontos })),
    progressoRespostas,
    quantosPalpitaram: Object.keys(palpitesPerguntaAtual).length,
    totalJogadores: sala.jogadores.length,
  };
}
