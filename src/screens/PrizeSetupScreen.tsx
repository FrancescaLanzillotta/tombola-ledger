import { validatePrizes } from '../domain/round';
import { computeDraftPotCents, useGameStore } from '../store/useGameStore';
import { formatEuro, formatSignedEuro } from '../utils/format';

export function PrizeSetupScreen() {
  const players = useGameStore((s) => s.players);
  const draftCardPriceCents = useGameStore((s) => s.draftCardPriceCents);
  const draftCardsByPlayerId = useGameStore((s) => s.draftCardsByPlayerId);
  const draftPrizes = useGameStore((s) => s.draftPrizes);

  const adjustDraftPrize = useGameStore((s) => s.adjustDraftPrize);
  const balanceDraftPrizes = useGameStore((s) => s.balanceDraftPrizes);
  const proceedToPrizeSetup = useGameStore((s) => s.proceedToPrizeSetup);
  const backToCardSetup = useGameStore((s) => s.backToCardSetup);
  const confirmAndStartRound = useGameStore((s) => s.confirmAndStartRound);

  const potCents = computeDraftPotCents(
    players,
    draftCardsByPlayerId,
    draftCardPriceCents
  );
  const validation = validatePrizes(potCents, draftPrizes);
  const step = potCents >= 1000 ? 50 : 10;

  const tombolaTarget =
    draftPrizes.find((p) => p.key === 'tombola') ??
    draftPrizes[draftPrizes.length - 1];
  const othersSum = draftPrizes.reduce(
    (sum, p) => (p.key === tombolaTarget?.key ? sum : sum + p.amountCents),
    0
  );
  const canAutoBalanceOnTombola = potCents - othersSum >= 0;

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div
        className={`rounded-2xl border px-4 py-3 ${
          validation.valid
            ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
            : validation.diffCents > 0
              ? 'bg-amber-950/60 border-amber-600/60 text-amber-200'
              : 'bg-rose-950/60 border-rose-600/60 text-rose-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">
            Montepremi: {formatEuro(potCents)}
          </span>
          <span className="text-sm font-bold">
            {validation.valid
              ? 'Bilanciato (0,00 €)'
              : validation.diffCents > 0
                ? `Da assegnare: ${formatSignedEuro(validation.diffCents)}`
                : `Sforamento: ${formatSignedEuro(validation.diffCents)}`}
          </span>
        </div>

        {!validation.valid && (
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={balanceDraftPrizes}
              disabled={!canAutoBalanceOnTombola}
              className="flex-1 rounded-xl bg-slate-100 py-2 text-xs font-bold text-slate-950 disabled:opacity-40 touch-manipulation"
            >
              Sposta differenza su Tombola
            </button>
            <button
              type="button"
              onClick={proceedToPrizeSetup}
              className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 touch-manipulation"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      <section className="flex-1 rounded-2xl bg-slate-900 p-3 border border-slate-800 space-y-2.5">
        {draftPrizes.map((prize) => (
          <div
            key={prize.key}
            className="flex items-center justify-between rounded-xl bg-slate-950 p-3 border border-slate-800"
          >
            <span className="font-semibold text-slate-100">{prize.label}</span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => adjustDraftPrize(prize.key, -step)}
                disabled={prize.amountCents <= 0}
                className="h-10 w-10 rounded-xl bg-slate-800 text-lg font-bold disabled:opacity-30 active:scale-95 touch-manipulation"
              >
                -
              </button>
              <span className="w-20 text-center font-bold tabular-nums text-slate-100">
                {formatEuro(prize.amountCents)}
              </span>
              <button
                type="button"
                onClick={() => adjustDraftPrize(prize.key, step)}
                className="h-10 w-10 rounded-xl bg-slate-800 text-lg font-bold active:scale-95 touch-manipulation"
              >
                +
              </button>
            </div>
          </div>
        ))}
      </section>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={backToCardSetup}
          className="rounded-2xl bg-slate-800 px-5 py-4 font-semibold text-slate-200 touch-manipulation"
        >
          Indietro
        </button>
        <button
          type="button"
          onClick={confirmAndStartRound}
          disabled={!validation.valid}
          className="flex-1 rounded-2xl bg-emerald-500 py-4 text-base font-bold text-slate-950 shadow-lg disabled:opacity-40 touch-manipulation"
        >
          Avvia Turno
        </button>
      </div>
    </div>
  );
}