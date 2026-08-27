import { kv as vercelKv } from "@vercel/kv";
import fs from "fs";
import path from "path";

// Wrapper fino em volta do banco de dados, só pra centralizar os nomes das
// chaves e deixar o resto do código sem precisar pensar em "como isso é
// guardado".
//
// Quando as variáveis do Vercel KV não estão configuradas (ex: rodando
// "npm run dev" no seu computador, sem ter conectado a Vercel ainda), usamos
// um arquivinho local (.dados-dev.json) só pra você conseguir testar o jogo
// inteiro sem precisar montar nenhum banco na nuvem primeiro. Assim que você
// fizer o deploy na Vercel com o KV conectado, ele passa a usar o banco de
// verdade automaticamente — esse arquivo local nunca é usado em produção.

const PREFIXO_SALA = "sala:";
const CHAVE_BANCO_PERGUNTAS = "perguntas:banco";
const TEMPO_EXPIRACAO_SALA = 60 * 60 * 24 * 14; // 14 dias, em segundos

const usandoBancoLocalDeTeste = !process.env.KV_REST_API_URL;
const ARQUIVO_LOCAL = path.join(process.cwd(), ".dados-dev.json");

function lerArquivoLocal() {
  try {
    return JSON.parse(fs.readFileSync(ARQUIVO_LOCAL, "utf8"));
  } catch {
    return {};
  }
}

function salvarArquivoLocal(dados) {
  fs.writeFileSync(ARQUIVO_LOCAL, JSON.stringify(dados, null, 2));
}

// Implementa só o pedacinho da API do @vercel/kv que este projeto usa
// (get / set / keys), guardando tudo num arquivo JSON na própria pasta.
const bancoLocalDeTeste = {
  async get(chave) {
    const dados = lerArquivoLocal();
    return chave in dados ? dados[chave] : null;
  },
  async set(chave, valor) {
    const dados = lerArquivoLocal();
    dados[chave] = valor;
    salvarArquivoLocal(dados);
    return "OK";
  },
  async keys(padrao) {
    const dados = lerArquivoLocal();
    const prefixo = padrao.replace("*", "");
    return Object.keys(dados).filter((chave) => chave.startsWith(prefixo));
  },
};

const kv = usandoBancoLocalDeTeste ? bancoLocalDeTeste : vercelKv;

export async function lerSala(codigo) {
  return kv.get(PREFIXO_SALA + codigo);
}

export async function salvarSala(sala) {
  await kv.set(PREFIXO_SALA + sala.codigo, sala, { ex: TEMPO_EXPIRACAO_SALA });
}

export async function listarCodigosSalas() {
  const chaves = await kv.keys(PREFIXO_SALA + "*");
  return chaves.map((chave) => chave.replace(PREFIXO_SALA, ""));
}

export async function lerBancoPerguntas() {
  return kv.get(CHAVE_BANCO_PERGUNTAS);
}

export async function salvarBancoPerguntas(banco) {
  await kv.set(CHAVE_BANCO_PERGUNTAS, banco);
}
