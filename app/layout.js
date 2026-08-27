import "./globals.css";

export const metadata = {
  title: "Dinâmica — Quem respondeu isso?",
  description: "Jogo pra grupo se conhecer melhor: responda, adivinhe quem escreveu o quê e pontue.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen">
        <div className="min-h-screen mx-auto max-w-xl px-4 py-6">{children}</div>
      </body>
    </html>
  );
}
