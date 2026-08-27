import { lerBancoPerguntas, salvarBancoPerguntas } from "./kv";
import { criarBancoInicial } from "./perguntasPadrao";
import { gerarId } from "./id";

// Garante que o banco de perguntas exista no KV. Na primeiríssima vez que
// o admin abrir o painel, isso semeia as perguntas padrão automaticamente
// — ela não precisa rodar nenhum script de setup.
export async function obterBancoPerguntas() {
  let banco = await lerBancoPerguntas();
  if (!banco || banco.length === 0) {
    banco = criarBancoInicial();
    await salvarBancoPerguntas(banco);
  }
  return banco;
}

export async function adicionarPergunta(texto) {
  const banco = await obterBancoPerguntas();
  const nova = { id: gerarId(), texto: texto.trim(), ativa: true, padrao: false };
  banco.push(nova);
  await salvarBancoPerguntas(banco);
  return nova;
}

export async function editarPergunta(id, dados) {
  const banco = await obterBancoPerguntas();
  const indice = banco.findIndex((p) => p.id === id);
  if (indice === -1) return null;
  banco[indice] = { ...banco[indice], ...dados };
  await salvarBancoPerguntas(banco);
  return banco[indice];
}

export async function removerPergunta(id) {
  const banco = await obterBancoPerguntas();
  const restante = banco.filter((p) => p.id !== id);
  await salvarBancoPerguntas(restante);
  return restante;
}
