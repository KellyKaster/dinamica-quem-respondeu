# Dinâmica — Quem respondeu isso?

Jogo pra grupo (5 a 6+ pessoas) se conhecer melhor: todo mundo responde as mesmas
perguntas, depois cada um tenta adivinhar quem escreveu cada resposta. Cada
palpite certo vale 1 ponto — sem bônus escondido, pontos e acertos são a
mesma coisa.

## Como funciona

- **Você (admin)** acessa `/admin`, entra com uma senha, escolhe as perguntas
  que vão entrar na partida (de um banco pronto ou perguntas suas) e cria uma
  sala. Isso gera um código de 4 dígitos.
- **Os jogadores** acessam o site, clicam em "Entrar em uma sala", digitam o
  código e o nome deles.
- Você controla o ritmo da partida pelo painel: inicia, avança de "respondendo"
  pra "adivinhando", revela as respostas e passa pra próxima pergunta.
- Se alguém cair da internet, é só reabrir o link e digitar o mesmo nome de
  novo — a pessoa volta pro jogo exatamente de onde parou.
- A qualquer momento (inclusive depois da partida acabar) você pode baixar um
  Excel com todas as respostas, palpites e o placar, direto do painel.

## Passo a passo pra colocar no ar

### 1. Criar o repositório no GitHub

Dentro desta pasta:

```bash
git init
git add .
git commit -m "Primeira versão do jogo"
```

Crie um repositório novo no GitHub (pode ser privado) e depois:

```bash
git remote add origin https://github.com/SEU-USUARIO/NOME-DO-REPO.git
git branch -M main
git push -u origin main
```

### 2. Criar o projeto na Vercel

1. Acesse [vercel.com](https://vercel.com), faça login (dá pra usar sua conta do GitHub).
2. Clique em **Add New → Project** e selecione o repositório que você acabou de criar.
3. Pode deixar todas as configurações no padrão (a Vercel já reconhece que é Next.js) e clicar em **Deploy**.
   - O primeiro deploy provavelmente vai falhar ou subir "quebrado" — é esperado, porque ainda falta o banco de dados e a senha de admin (próximos passos). Não tem problema.

### 3. Criar o banco de dados (Vercel KV)

1. No painel do seu projeto na Vercel, vá na aba **Storage**.
2. Clique em **Create Database** → escolha **KV** (Redis).
3. Dê um nome (ex: `dinamica-db`) e clique em **Connect** pro seu projeto.
4. A Vercel já preenche sozinha as variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN` — você não precisa copiar nada manualmente.

### 4. Definir a senha de administrador

1. Ainda no painel do projeto, vá em **Settings → Environment Variables**.
2. Adicione uma variável:
   - Nome: `ADMIN_PASSWORD`
   - Valor: a senha que você quer usar pra entrar em `/admin`
3. Salve.

### 5. Rodar o deploy de novo

Em **Deployments**, clique nos "..." do último deploy e escolha **Redeploy**
(ou simplesmente dê um `git push` de qualquer alteração). Agora com o banco e
a senha configurados, o site deve subir certinho.

### 6. Testar

- Abra a URL que a Vercel te deu, algo como `https://dinamica-xxxx.vercel.app`.
- Acesse `/admin`, entre com a senha, escolha algumas perguntas e crie uma sala.
- Em outro navegador (ou celular), acesse a URL principal, clique em "Entrar em uma sala" e use o código gerado.

## Rodando localmente (opcional, pra testar antes de subir)

Se quiser rodar no seu computador antes de colocar no ar:

```bash
npm install
```

Copie `.env.example` para `.env.local` e preencha `ADMIN_PASSWORD` com
qualquer senha de teste. Pra usar o Vercel KV localmente, rode `vercel env pull`
depois de conectar o projeto (ou rode com um Redis local só pra teste — mas o
mais simples é testar direto na Vercel mesmo, já que o deploy é rápido).

```bash
npm run dev
```

## Estrutura do projeto

```
app/
  page.js                    → tela inicial
  entrar/page.js             → jogador entra com código + nome
  sala/[codigo]/page.js      → tela do jogo (responder, adivinhar, revelação, placar)
  admin/page.js               → login do administrador
  admin/painel/page.js        → painel: perguntas, criar sala, acompanhar, exportar
  api/                        → rotas de backend (sala, perguntas, login etc.)
lib/
  sala.js                     → toda a regra do jogo (fases, pontuação)
  perguntas.js                → gerenciamento do banco de perguntas
  perguntasPadrao.js           → as perguntas sugeridas iniciais
  kv.js                       → acesso ao banco de dados (Vercel KV)
  auth.js                     → login do administrador
  exportar.js                  → geração do Excel
```

## Observações

- O jogo foi escrito e revisado manualmente (sintaxe verificada com o
  compilador do TypeScript, em modo "só checar", já que este ambiente de
  desenvolvimento não teve acesso à internet pra baixar as dependências e
  rodar um build completo). O primeiro `npm install` + deploy na Vercel é o
  momento em que as dependências realmente são baixadas — se algo não subir
  de primeira, me mostre o erro do log da Vercel que a gente ajusta rapidinho.
- As perguntas selecionadas para uma sala ficam "fixas" naquela sala mesmo que
  você edite o banco depois — então dá pra ajustar o banco entre uma partida e
  outra sem afetar uma sala já em andamento.
- Uma sala expira automaticamente depois de 14 dias sem uso, só pra não acumular
  dados para sempre no banco (isso é configurável em `lib/kv.js`, na constante
  `TEMPO_EXPIRACAO_SALA`, se você quiser manter por mais tempo).
