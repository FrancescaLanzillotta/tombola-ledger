import { useState, type FormEvent } from 'react';
import { useGameStore } from '../store/useGameStore';
import { formatEuro } from '../utils/format';

const PRICE_PRESETS = [20, 50, 100, 200];

export function LobbyScreen() {
  const [name, setName] = useState('');
  const players = useGameStore((s) => s.players);
  const draftCardPriceCents = useGameStore((s) => s.draftCardPriceCents);
  const addPlayer = useGameStore((s) => s.addPlayer);
  const removePlayer = useGameStore((s) => s.removePlayer);
  const setDraftCardPrice = useGameStore((s) => s.setDraftCardPrice);
  const goToCardSetup = useGameStore((s) => s.goToCardSetup);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addPlayer(name);
    setName('');
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <section className="rounded-2xl bg-slate-900 p-4 border border-slate-800">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Prezzo base cartella
        </label>
        <div className="grid grid-cols-4 gap-2">
          {PRICE_PRESETS.map((cents) => (
            <button
              key={cents}
              type="button"
              onClick={() => setDraftCardPrice(cents)}
              className={`rounded-xl py-2.5 text-sm font-semibold transition touch-manipulation ${
                draftCardPriceCents === cents
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {formatEuro(cents)}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-1 flex-col rounded-2xl bg-slate-900 p-4 border border-slate-800">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
          Giocatori al tavolo ({players.length})
        </h2>

        <form onSubmit={handleSubmit} className="mb-4 flex gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome giocatore..."
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-40 touch-manipulation"
          >
            Aggiungi
          </button>
        </form>

        {players.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Aggiungi almeno 2 giocatori per iniziare la partita.
          </p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {players.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2.5">
                <span className="font-medium text-slate-100">{p.name}</span>
                <button
                  type="button"
                  onClick={() => removePlayer(p.id)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-400 hover:bg-rose-950/50"
                >
                  Rimuovi
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="button"
        onClick={goToCardSetup}
        disabled={players.length < 2}
        className="w-full rounded-2xl bg-emerald-500 py-4 text-base font-bold text-slate-950 shadow-lg disabled:opacity-40 touch-manipulation"
      >
        Inizia Partita
      </button>
    </div>
  );
}