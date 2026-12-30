import { useState } from 'react';
import { calculateSettlement } from '../domain/settlement';
import { useGameStore, type CompletedRound } from '../store/useGameStore';
import { formatEuro, formatSignedEuro } from '../utils/format';
import { buildSettlementMessage } from '../utils/share';

type SummaryTab = 'BALANCES' | 'SETTLEMENT' | 'HISTORY';

export function SummaryScreen() {
  const [tab, setTab] = useState<SummaryTab>('BALANCES');
  const [copyFeedback, setCopyFeedback] = useState(false);

  const players = useGameStore((s) => s.players);
  const activeRound = useGameStore((s) => s.activeRound);
  const completedRounds = useGameStore((s) => s.completedRounds);
  const roundNumber = useGameStore((s) => s.roundNumber);
  const undoPrize = useGameStore((s) => s.undoPrize);
  const prepareNextRound = useGameStore((s) => s.prepareNextRound);

  const sortedPlayers = [...players].sort(
    (a, b) => b.balanceCents - a.balanceCents
  );
  const transfers = calculateSettlement(players);
  const canUndoLastPrize =
    activeRound !== null && activeRound.undoStack.length > 0;

  const allRounds: CompletedRound[] =
    activeRound && activeRound.phase === 'COMPLETED'
      ? [...completedRounds, activeRound]
      : completedRounds;

  const playerNameById = new Map(players.map((p) => [p.id, p.name]));

  const handleShare = async () => {
    const text = buildSettlementMessage(players, transfers, allRounds.length);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Tombola Ledger', text });
        return;
      } catch {
        // User dismissed native share sheet or share failed
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      setCopyFeedback(true);
      window.setTimeout(() => setCopyFeedback(false), 2500);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-center justify-between rounded-2xl bg-slate-900 p-4 border border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Fine Turno {roundNumber}
          </p>
          <h2 className="text-lg font-bold text-slate-100">Situazione Conti</h2>
        </div>
        {canUndoLastPrize && (
          <button
            type="button"
            onClick={undoPrize}
            className="rounded-xl bg-amber-500/20 border border-amber-500/40 px-3 py-2 text-xs font-bold text-amber-300 touch-manipulation"
          >
            Annulla ultimo premio
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-900 p-1.5 border border-slate-800">
        <button
          type="button"
          onClick={() => setTab('BALANCES')}
          className={`rounded-xl py-2.5 text-xs font-bold transition ${
            tab === 'BALANCES' ? 'bg-slate-800 text-slate-100' : 'text-slate-400'
          }`}
        >
          Saldi
        </button>
        <button
          type="button"
          onClick={() => setTab('SETTLEMENT')}
          className={`rounded-xl py-2.5 text-xs font-bold transition ${
            tab === 'SETTLEMENT' ? 'bg-slate-800 text-slate-100' : 'text-slate-400'
          }`}
        >
          Regola Conti
        </button>
        <button
          type="button"
          onClick={() => setTab('HISTORY')}
          className={`rounded-xl py-2.5 text-xs font-bold transition ${
            tab === 'HISTORY' ? 'bg-slate-800 text-slate-100' : 'text-slate-400'
          }`}
        >
          Storico ({allRounds.length})
        </button>
      </div>

      <section className="flex-1 rounded-2xl bg-slate-900 p-4 border border-slate-800 overflow-y-auto">
        {tab === 'BALANCES' && (
          <ul className="divide-y divide-slate-800">
            {sortedPlayers.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-3">
                <span className="font-medium text-slate-100">{p.name}</span>
                <span
                  className={`font-bold tabular-nums ${
                    p.balanceCents > 0
                      ? 'text-emerald-400'
                      : p.balanceCents < 0
                        ? 'text-rose-400'
                        : 'text-slate-400'
                  }`}
                >
                  {formatSignedEuro(p.balanceCents)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {tab === 'SETTLEMENT' &&
          (transfers.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Tutti i saldi sono in pareggio (0,00 €).
            </p>
          ) : (
            <ul className="space-y-2.5">
              {transfers.map((t, idx) => (
                <li
                  key={`${t.fromPlayerId}-${t.toPlayerId}-${idx}`}
                  className="flex items-center justify-between rounded-xl bg-slate-950 p-3.5 border border-slate-800"
                >
                  <div className="text-sm">
                    <span className="font-bold text-rose-300">{t.fromName}</span>
                    <span className="mx-2 text-slate-500">paga a</span>
                    <span className="font-bold text-emerald-300">{t.toName}</span>
                  </div>
                  <span className="font-extrabold tabular-nums text-slate-100">
                    {formatEuro(t.amountCents)}
                  </span>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'HISTORY' &&
          (allRounds.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Nessun turno completato finora.
            </p>
          ) : (
            <div className="space-y-3">
              {[...allRounds].reverse().map((r) => (
                <div
                  key={r.roundNumber}
                  className="rounded-xl bg-slate-950 p-3.5 border border-slate-800"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Turno {r.roundNumber}
                    </span>
                    <span className="text-xs text-slate-400">
                      Montepremi: {formatEuro(r.potCents)}
                    </span>
                  </div>
                  <ul className="space-y-1 text-xs">
                    {r.prizes.map((pr) => {
                      const names = pr.winnerIds
                        .map((id) => playerNameById.get(id) ?? '—')
                        .join(', ');
                      return (
                        <li key={pr.key} className="flex justify-between gap-2">
                          <span className="text-slate-400">
                            {pr.label} ({formatEuro(pr.amountCents)})
                          </span>
                          <span className="font-semibold text-slate-200 text-right">
                            {names}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          ))}
      </section>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => void handleShare()}
          className="w-full rounded-2xl bg-slate-800 py-3.5 text-sm font-bold text-emerald-300 border border-slate-700 touch-manipulation"
        >
          {copyFeedback
            ? 'Riepilogo copiato negli appunti!'
            : 'Condividi Riepilogo (WhatsApp)'}
        </button>

        <button
          type="button"
          onClick={prepareNextRound}
          className="w-full rounded-2xl bg-emerald-500 py-4 text-base font-bold text-slate-950 shadow-lg touch-manipulation"
        >
          Nuovo Turno
        </button>
      </div>
    </div>
  );
}