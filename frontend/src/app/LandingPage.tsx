import { Link } from 'react-router-dom';

export function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-black tracking-tight">HSD-SDU Quizz</h1>
      <p className="text-slate-400">
        Geliştirmek istediğiniz rol ekranını seçin:
      </p>
      <div className="grid w-full gap-3 sm:grid-cols-3">
        <Link
          to="/play"
          className="rounded-2xl border border-slate-800 bg-slate-900 p-5 font-semibold hover:border-indigo-500"
        >
          Oyuncu (/play)
        </Link>
        <Link
          to="/host"
          className="rounded-2xl border border-slate-800 bg-slate-900 p-5 font-semibold hover:border-indigo-500"
        >
          Host (/host)
        </Link>
        <Link
          to="/builder"
          className="rounded-2xl border border-slate-800 bg-slate-900 p-5 font-semibold hover:border-indigo-500"
        >
          Quiz Builder (/builder)
        </Link>
      </div>
    </main>
  );
}
