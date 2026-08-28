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
//
// Em produção, NÃO usamos o pacote @vercel/kv: descobrimos que a chamada
// HTTP que ele faz por baixo dos panos pro Upstash estava sendo cacheada
// pela Vercel (aparecia "Using cache" nos logs), fazendo o app às vezes ler
// dados "velhos" do banco mesmo logo depois de uma escrita — foi a causa de
// jogadores "sumindo" da sala. Aqui a gente fala direto com a API REST do
// Upstash (é bem simples: um POST com o comando Redis num array JSON) e
// desliga o cache explicitamente em cada chamada, garantindo que a leitura
// é sempre a mais recente.

const PREFIXO_SALA = "sala:";
const CHAVE_BANCO_PERGUNTAS = "perguntas:banco";
const TEMPO_EXPIRACAO_SALA = 60 * 60 * 24 * 14; // 14 dias, em segundos

const usandoBancoLocalDeTeste = !process.env.KV_REST_API_URL;
const ARQUIVO_LOCAL = path.join(process.cwd(), ".dados-dev.json");

const KV_URL = process.env.KV_REST_API_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN;

// Fala direto com a API REST do Upstash (documentação:
// https://upstash.com/docs/redis/features/restapi). É só um POST com o
// comando do Redis dentro de um array JSON, por exemplo:
//   ["GET", "sala:1234"]
//   ["SET", "sala:1234", "{...}", "EX", "100"]
// A resposta vem como { result: ... } ou { error: "..." }.
//
// O detalhe importante aqui é o "cache: no-store": sem isso, a Vercel pode
// cachear essa chamada HTTP internamente e nos devolver uma resposta
// "velha" mesmo depois de uma escrita mais recente — foi exatamente esse
// cache que causava jogadores "sumindo" da sala.
async function upstashComando(comando) {
  const resposta = await fetch(KV_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(comando),
    cache: "no-store",
  });

  const dados = await resposta.json();
  if (dados.error) {
    throw new Error(`Erro do Upstash: ${dados.error}`);
  }
  return dados.result;
}

// Implementa só o pedacinho da API do @vercel/kv que este projeto usa
// (get / set / keys), falando direto com a API REST do Upstash.
const clienteUpstash = {
  async get(chave) {
    const valor = await upstashComando(["GET", chave]);
    if (valor === null || valor === undefined) return null;
    // O @vercel/kv guardava os objetos já "desserializados"; como aqui
    // guardamos tudo como texto (JSON.stringify no set), precisamos fazer
    // o parse de volta na leitura.
    try {
      return JSON.parse(valor);
    } catch {
      return valor;
    }
  },
  async set(chave, valor, opcoes) {
    const texto = typeof valor === "string" ? valor : JSON.stringify(valor);
    const comando = ["SET", chave, texto];
    if (opcoes && opcoes.ex) {
      comando.push("EX", String(opcoes.ex));
    }
    await upstashComando(comando);
    return "OK";
  },
  async keys(padrao) {
    const chaves = [];
    let cursor = "0";
    do {
      const resultado = await upstashComando(["SCAN", cursor, "MATCH", padrao, "COUNT", "100"]);
      cursor = resultado[0];
      chaves.push(...resultado[1]);
    } while (cursor !== "0");
    return chaves;
  },
};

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

const kv = usandoBancoLocalDeTeste ? bancoLocalDeTeste : clienteUpstash;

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
