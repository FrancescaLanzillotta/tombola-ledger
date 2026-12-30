import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { formatEuro, formatSignedEuro } from '../utils/format';
import { useWakeLock } from '../hooks/useWakeLock';

export function LiveRoundScreen() {
  const [selectedWinnerIds, setSelectedWinnerIds] = useState<string[]>([]);
  const players = useGameStore((s) => s.players);
  const activeRound = useGameStore((s) => s.activeRound);
  const assignPrize = useGameStore((s) => s.assignPrize);
  const undoPrize = useGameStore((s) => s.undoPrize);

  useWakeLock(Boolean(activeRound));
  
  if (!activeRound) return null;
  const currentPrize = activeRound.prizes[activeRound.currentPrizeIndex];
  if (!currentPrize) return null;

  const toggleWinner = (playerId: string) => {
    setSelectedWinnerIds((prev) =>
      prev.includes(playerId)
        ? prev.filter((id) => id !== playerId)
        : [...prev, playerId]
    );
  };

  const handleConfirmWin = () => {
    if (selectedWinnerIds.length === 0) return;
    assignPrize(selectedWinnerIds);
    setSelectedWinnerIds([]);
  };

  const handleUndo = () => {
    undoPrize();
    setSelectedWinnerIds([]);
  };

  const splitPreviewCents =
    selectedWinnerIds.length > 1
      ? Math.floor(currentPrize.amountCents / selectedWinnerIds.length)
      : null;

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {activeRound.prizes.map((pr, idx) => {
          const isDone = idx < activeRound.currentPrizeIndex;
          const isCurrent = idx === activeRound.currentPrizeIndex;
          return (
            <span
              key={pr.key}
              className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                isCurrent
                  ? 'bg-emerald-500 text-slate-950'
                  : isDone
                    ? 'bg-slate-800/60 text-slate-500 line-through'
                    : 'bg-slate-900 text-slate-400 border border-slate-800'
              }`}
            >
              {pr.label} {formatEuro(pr.amountCents)}
            </span>
          );
        })}
      </div>

      <section className="rounded-2xl bg-linear-to-br from-emerald-500 to-teal-600 p-5 text-slate-950 shadow-lg">
        <p className="text-xs font-bold uppercase tracking-wider opacity-80">
          Turno {activeRound.roundNumber} • Premio in palio
        </p>
        <div className="mt-1 flex items-baseline justify-between">
          <h2 className="text-3xl font-black uppercase">{currentPrize.label}</h2>
          <span className="text-3xl font-black">
            {formatEuro(currentPrize.amountCents)}
          </span>
        </div>
        <p className="mt-2 text-xs font-semibold opacity-85">
          {splitPreviewCents !== null
            ? `Ex-aequo (${selectedWinnerIds.length} vincitori): ${formatEuro(splitPreviewCents)} a testa`
            : 'Tocca uno o più giocatori in caso di vincita ex-aequo'}
        </p>
      </section>

      <section className="flex-1 rounded-2xl bg-slate-900 p-3 border border-slate-800 space-y-2">
        {players.map((p) => {
          const cardsInRound = activeRound.cardsByPlayerId[p.id] ?? 0;
          const eligible = cardsInRound > 0;
          const isSelected = selectedWinnerIds.includes(p.id);

          return (
            <button
              key={p.id}
              type="button"
              disabled={!eligible}
              onClick={() => toggleWinner(p.id)}
              className={`flex w-full items-center justify-between rounded-xl p-3.5 border text-left transition touch-manipulation ${
                !eligible
                  ? 'bg-slate-950/30 border-slate-800/40 opacity-40 cursor-not-allowed'
                  : isSelected
                    ? 'bg-emerald-500/20 border-emerald-400 ring-1 ring-emerald-400'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <p className="font-semibold text-slate-100">{p.name}</p>
                <p className="text-xs text-slate-400">
                  {eligible
                    ? `${cardsInRound} ${cardsInRound === 1 ? 'cartella' : 'cartelle'}`
                    : 'In pausa (non selezionabile)'}
                </p>
              </div>
              <span
                className={`text-sm font-bold tabular-nums ${
                  p.balanceCents >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatSignedEuro(p.balanceCents)}
              </span>
            </button>
          );
        })}
      </section>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleUndo}
          disabled={activeRound.undoStack.length === 0}
          className="rounded-2xl bg-slate-800 px-4 py-4 text-sm font-semibold text-amber-300 disabled:opacity-35 touch-manipulation"
        >
          Annulla
        </button>
        <button
          type="button"
          onClick={handleConfirmWin}
          disabled={selectedWinnerIds.length === 0}
          className="flex-1 rounded-2xl bg-emerald-500 py-4 text-base font-bold text-slate-950 shadow-lg disabled:opacity-40 touch-manipulation"
        >
          Assegna {currentPrize.label}
        </button>
      </div>
    </div>
  );
}