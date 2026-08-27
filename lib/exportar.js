import * as XLSX from "xlsx";

function nomeDoJogador(sala, jogadorId) {
  const jogador = sala.jogadores.find((j) => j.id === jogadorId);
  return jogador ? jogador.nome : jogadorId;
}

// Monta um arquivo .xlsx com três abas: respostas de cada um, os palpites
// de todo mundo (e se acertaram) e o placar final. É o que dá pra admin
// aquele "posso abrir e conferir depois", sem precisar mexer em nenhum
// banco de dados diretamente.
export function gerarPlanilhaSala(sala) {
  const linhasRespostas = [["Pergunta", "Jogador", "Resposta"]];
  const linhasPalpites = [["Pergunta", "Quem Palpitou", "Resposta De (Autor Real)", "Chute", "Acertou?"]];

  sala.perguntas.forEach((pergunta) => {
    const respostas = sala.respostas[pergunta.id] || {};
    Object.entries(respostas).forEach(([autorId, texto]) => {
      linhasRespostas.push([pergunta.texto, nomeDoJogador(sala, autorId), texto]);
    });

    const palpites = sala.palpites[pergunta.id] || {};
    Object.entries(palpites).forEach(([guesserId, chutes]) => {
      Object.entries(chutes).forEach(([autorId, chuteId]) => {
        linhasPalpites.push([
          pergunta.texto,
          nomeDoJogador(sala, guesserId),
          nomeDoJogador(sala, autorId),
          nomeDoJogador(sala, chuteId),
          chuteId === autorId ? "Sim" : "Não",
        ]);
      });
    });
  });

  const linhasPlacar = [["Jogador", "Pontos"]];
  [...sala.jogadores]
    .sort((a, b) => b.pontos - a.pontos)
    .forEach((jogador) => {
      linhasPlacar.push([jogador.nome, jogador.pontos]);
    });

  const livro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(livro, XLSX.utils.aoa_to_sheet(linhasRespostas), "Respostas");
  XLSX.utils.book_append_sheet(livro, XLSX.utils.aoa_to_sheet(linhasPalpites), "Palpites");
  XLSX.utils.book_append_sheet(livro, XLSX.utils.aoa_to_sheet(linhasPlacar), "Placar");

  return XLSX.write(livro, { type: "buffer", bookType: "xlsx" });
}
