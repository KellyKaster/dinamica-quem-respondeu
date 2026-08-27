// Banco de perguntas sugeridas, pré-carregado na primeira vez que o admin
// abrir o painel. Podem ser editadas, desativadas ou você pode adicionar
// as suas próprias — isso tudo é feito depois, direto na tela de admin.

export const PERGUNTAS_PADRAO = [
  "Se você ganhasse na mega-sena hoje, que sonho realizaria primeiro?",
  "Qual comida você nunca teria coragem de experimentar?",
  "Qual foi a mentira mais convincente que você já contou?",
  "Se pudesse ter um superpoder por um dia, qual seria e o que faria com ele?",
  "Qual seria a trilha sonora da sua vida em uma única música?",
  "Se pudesse trocar de profissão amanhã sem perder dinheiro, o que escolheria?",
  "Qual é o seu maior medo bobo/irracional?",
  "Qual destino dos sonhos você ainda não visitou?",
  "Qual foi a decisão mais estranha que você tomou e não se arrepende?",
  "Se você pudesse jantar com uma pessoa (viva ou morta), quem seria?",
  "Qual filme ou série você assistiria pela centésima vez sem enjoar?",
  "Qual foi o pior corte de cabelo ou decisão de moda da sua vida?",
  "Se seu pet (ou um imaginário) pudesse falar por um dia, o que ele diria sobre você?",
  "Qual app você mais usa e tem vergonha de admitir?",
  "Se você tivesse que comer uma única comida pelo resto da vida, qual seria?",
  "Qual foi a coisa mais cara que você comprou por impulso?",
  "Se pudesse voltar no tempo e dar um conselho pra você de 15 anos, qual seria?",
  "Qual talento inútil você tem que ninguém sabe?",
  "Se você fosse obrigado(a) a se mudar de país amanhã, qual escolheria?",
  "Qual foi o presente mais estranho que você já ganhou?",
  "Se pudesse aprender qualquer habilidade instantaneamente, qual escolheria?",
  "Qual é a série ou saga que você recomenda de olhos fechados?",
  "Qual foi a última vez que você riu até chorar? O que aconteceu?",
  "Se você pudesse ter qualquer animal de estimação, sem limites, qual seria?",
  "Qual é a sua teoria da conspiração favorita (mesmo sem acreditar nela)?",
  "Se sua vida fosse um filme, qual seria o título?",
  "Qual foi o emprego ou trabalho mais estranho que você já teve (ou sonhou ter)?",
  "Se você pudesse reviver um dia da sua vida exatamente como foi, qual seria?",
  "Qual hábito seu, você sabe, incomoda um pouco as pessoas ao redor?",
  "Se ganhasse um troféu por algo que você faz sem perceber, qual seria o troféu?",
];

export function criarBancoInicial() {
  return PERGUNTAS_PADRAO.map((texto, indice) => ({
    id: `padrao-${indice + 1}`,
    texto,
    ativa: true,
    padrao: true,
  }));
}
