import { useState, type FormEvent } from 'react';
import { computeDraftPotCents, useGameStore } from '../store/useGameStore';
import { formatEuro, formatSignedEuro } from '../utils/format';

export function CardSetupScreen() {
  const [newPlayerName, setNewPlayerName] = useState('');
  const roundNumber = useGameStore((s) => s.roundNumber);
  const players = useGameStore((s) => s.players);
  const draftCardPriceCents = useGameStore((s) => s.draftCardPriceCents);
  const includeTombolino = useGameStore((s) => s.includeTombolino);
  const draftCardsByPlayerId = useGameStore((s) => s.draftCardsByPlayerId);

  const setDraftCardPrice = useGameStore((s) => s.setDraftCardPrice);
  const setIncludeTombolino = useGameStore((s) => s.setIncludeTombolino);
  const adjustPlayerCards = useGameStore((s) => s.adjustPlayerCards);
  const togglePlayerActive = useGameStore((s) => s.togglePlayerActive);
  const addPlayer = useGameStore((s) => s.addPlayer);
  const proceedToPrizeSetup = useGameStore((s) => s.proceedToPrizeSetup);

  const potCents = computeDraftPotCents(
    players,
    draftCardsByPlayerId,
    draftCardPriceCents
  );

  const handleAddLatecomer = (e: FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    addPlayer(newPlayerName);
    setNewPlayerName('');
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-center justify-between rounded-2xl bg-emerald-950/60 border border-emerald-700/50 px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Turno {roundNumber}
          </p>
          <p className="text-sm text-slate-300">Montepremi provvisorio</p>
        </div>
        <p className="text-2xl font-extrabold text-emerald-300">
          {formatEuro(potCents)}
        </p>
      </div>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-slate-900 p-3 border border-slate-800">
          <span className="block text-xs text-slate-400 mb-1.5">Prezzo cartella</span>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setDraftCardPrice(Math.max(10, draftCardPriceCents - 10))}
              disabled={draftCardPriceCents <= 10}
              className="h-9 w-9 rounded-xl bg-slate-800 text-lg font-bold disabled:opacity-40 touch-manipulation"
            >
              -
            </button>
            <span className="font-bold text-slate-100">
              {formatEuro(draftCardPriceCents)}
            </span>
            <button
              type="button"
              onClick={() => setDraftCardPrice(draftCardPriceCents + 10)}
              className="h-9 w-9 rounded-xl bg-slate-800 text-lg font-bold touch-manipulation"
            >
              +
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIncludeTombolino(!includeTombolino)}
          className={`flex flex-col justify-between rounded-2xl p-3 border text-left transition touch-manipulation ${
            includeTombolino
              ? 'bg-amber-500/15 border-amber-500/60 text-amber-200'
              : 'bg-slate-900 border-slate-800 text-slate-300'
          }`}
        >
          <span className="text-xs text-slate-400">Premio extra</span>
          <span className="font-bold">
            Tombolino: {includeTombolino ? 'ON' : 'OFF'}
          </span>
        </button>
      </section>

      <section className="flex-1 rounded-2xl bg-slate-900 p-3 border border-slate-800 space-y-2.5">
        {players.map((p) => {
          const cards = p.active ? (draftCardsByPlayerId[p.id] ?? 0) : 0;
          return (
            <div
              key={p.id}
              className={`flex items-center justify-between rounded-xl p-2.5 border transition ${
                p.active
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-slate-950/40 border-slate-800/50 opacity-50'
              }`}
            >
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold text-slate-100">
                    {p.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePlayerActive(p.id)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold touch-manipulation ${
                      p.active
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {p.active ? 'In gara' : 'In pausa'}
                  </button>
                </div>
                <span className="text-xs text-slate-400">
                  Saldo: {formatSignedEuro(p.balanceCents)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustPlayerCards(p.id, -1)}
                  disabled={!p.active || cards <= 0}
                  className="h-11 w-11 rounded-xl bg-slate-800 text-xl font-bold text-slate-100 disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 touch-manipulation"
                >
                  -
                </button>
                <span className="w-7 text-center text-lg font-bold tabular-nums">
                  {cards}
                </span>
                <button
                  type="button"
                  onClick={() => adjustPlayerCards(p.id, 1)}
                  disabled={!p.active}
                  className="h-11 w-11 rounded-xl bg-emerald-500 text-xl font-bold text-slate-950 disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 touch-manipulation"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}

        <form onSubmit={handleAddLatecomer} className="flex gap-2 pt-2">
          <input
            type="text"
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            placeholder="+ Aggiungi giocatore in corsa..."
            className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          {newPlayerName.trim() && (
            <button
              type="submit"
              className="rounded-xl bg-slate-800 px-3 py-2 text-sm font-semibold text-emerald-400"
            >
              Inserisci
            </button>
          )}
        </form>
      </section>

      <button
        type="button"
        onClick={proceedToPrizeSetup}
        disabled={potCents <= 0}
        className="w-full rounded-2xl bg-emerald-500 py-4 text-base font-bold text-slate-950 shadow-lg disabled:opacity-40 touch-manipulation"
      >
        Definisci Premi ({formatEuro(potCents)})
      </button>
    </div>
  );
}