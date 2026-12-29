import { ServerStatus } from '../components/ServerStatus.jsx';

export function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="mx-auto flex max-w-5xl items-center gap-2.5 px-6 py-6">
        <img src="/favicon.svg" alt="" className="size-7" />
        <span className="text-lg font-semibold">CashGrid</span>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Learn to trade without risking real money
        </h1>
        <p className="mt-5 max-w-xl text-lg text-slate-600">
          Practise buying and selling stocks with virtual cash and simulated prices.
        </p>
        <div className="mt-12 border-t border-slate-200 pt-6">
          <ServerStatus />
        </div>
      </main>
    </div>
  );
}
