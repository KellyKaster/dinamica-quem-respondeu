// Funções auxiliares para gerar códigos e normalizar nomes de jogadores.

export function gerarCodigoSala() {
  // Código numérico de 4 dígitos, fácil de digitar e falar em voz alta.
  const numero = Math.floor(1000 + Math.random() * 9000);
  return String(numero);
}

export function gerarId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// Transforma o nome digitado num identificador estável dentro da sala.
// "João Pedro" -> "joao-pedro". Isso é o que permite a pessoa "reconectar"
// digitando o mesmo nome de novo se cair da partida.
export function slugificarNome(nome) {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // remove acentos (combining diacritics)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 40);
}
