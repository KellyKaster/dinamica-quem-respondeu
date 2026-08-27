import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-col gap-8 items-center text-center mt-10">
      <div>
        <h1 className="text-3xl font-bold">Quem respondeu isso? 🕵️</h1>
        <p className="text-white/60 mt-2">
          O jogo de perguntas pra descobrir o quanto vocês realmente se conhecem.
        </p>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        <Link href="/entrar" className="btn">
          Entrar em uma sala
        </Link>
        <Link href="/admin" className="btn-secundario">
          Sou administrador(a)
        </Link>
      </div>
    </main>
  );
}
