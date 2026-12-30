import { CardSetupScreen } from './screens/CardSetupScreen';
import { LiveRoundScreen } from './screens/LiveRoundScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { PrizeSetupScreen } from './screens/PrizeSetupScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const resetMatch = useGameStore((s) => s.resetMatch);

  const handleReset = () => {
    if (
      window.confirm(
        'Vuoi davvero terminare la partita e azzerare tutti i saldi?'
      )
    ) {
      resetMatch();
    }
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-4">
        <header className="mb-4 flex items-center justify-between">
          <h1 className="text-lg font-extrabold tracking-tight text-slate-100">
            Tombola <span className="text-emerald-400">Ledger</span>
          </h1>
          {screen !== 'LOBBY' && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-900 hover:text-rose-400"
            >
              Nuova Partita
            </button>
          )}
        </header>

        {screen === 'LOBBY' && <LobbyScreen />}
        {screen === 'SETUP_CARDS' && <CardSetupScreen />}
        {screen === 'SETUP_PRIZES' && <PrizeSetupScreen />}
        {screen === 'LIVE' && <LiveRoundScreen />}
        {screen === 'SUMMARY' && <SummaryScreen />}
      </div>
    </div>
  );
}