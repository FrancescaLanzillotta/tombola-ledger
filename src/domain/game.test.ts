import { describe, it, expect } from 'vitest';
import { calculateDefaultPrizes } from './prizes';
import {
  assignCurrentPrize,
  balanceRemainderOnLastPrize,
  getLedgerInvariantDelta,
  startLiveRound,
  undoLastPrize,
  validatePrizes,
} from './round';
import { calculateSettlement } from './settlement';
import type { Player } from './types';

function makePlayers(names: string[]): Player[] {
  return names.map((name, idx) => ({
    id: `p${idx + 1}`,
    name,
    active: true,
    balanceCents: 0,
    lastCardsCount: 2,
  }));
}

describe('Round lifecycle & Undo', () => {
  it('valida lo scarto premi e ribilancia automaticamente sulla Tombola', () => {
    const prizes = calculateDefaultPrizes(1000);
    prizes[0].amountCents += 100; // Sforamento manuale di +1,00 €

    const invalidCheck = validatePrizes(1000, prizes);
    expect(invalidCheck.valid).toBe(false);
    expect(invalidCheck.diffCents).toBe(-100);

    const rebalanced = balanceRemainderOnLastPrize(1000, prizes);
    expect(validatePrizes(1000, rebalanced).valid).toBe(true);
  });

  it('gestisce ex-aequo con resto sulla Tombola e ripristina tutto con Undo', () => {
    const initialPlayers = makePlayers(['Marco', 'Giulia', 'Luca']);
    // 3 giocatori x 2 cartelle x 0,50 € = 3,00 € (300 cent)
    // Ambo su 300 cent -> 15 cent? Con step=10: Ambo=10, Terna=30, Quaterna=50, Cinquina=80, Tombola=130
    const prizes = calculateDefaultPrizes(300);
    const initialTombola = prizes[4].amountCents;

    let state = startLiveRound({
      roundNumber: 1,
      cardPriceCents: 50,
      players: initialPlayers,
      cardsByPlayerId: { p1: 2, p2: 2, p3: 2 },
      prizes,
    });

    expect(getLedgerInvariantDelta(state.players, state.round)).toBe(0);

    // Tutti e 3 vincono l'Ambo (10 cent / 3 = 3 cent a testa, resto 1 cent sulla Tombola)
    state = assignCurrentPrize(state.players, state.round, ['p1', 'p2', 'p3']);
    expect(state.round.prizes[4].amountCents).toBe(initialTombola + 1);
    expect(getLedgerInvariantDelta(state.players, state.round)).toBe(0);

    // Falso allarme! Undo dell'Ambo
    state = undoLastPrize(state.round);
    expect(state.round.currentPrizeIndex).toBe(0);
    expect(state.round.prizes[4].amountCents).toBe(initialTombola);
    expect(state.players.map((p) => p.balanceCents)).toEqual([-100, -100, -100]);
    expect(getLedgerInvariantDelta(state.players, state.round)).toBe(0);
  });
});

describe('Simulazione globale 5 turni + Chiusura conti', () => {
  it('mantiene invariante == 0 ad ogni singola azione su 5 turni e regola i conti a zero', () => {
    let players = makePlayers(['Marco', 'Giulia', 'Luca', 'Sara', 'Paolo']);

    const scenarios = [
      { price: 50, cards: { p1: 2, p2: 3, p3: 1, p4: 2, p5: 2 } },
      { price: 50, cards: { p1: 2, p2: 3, p3: 0, p4: 2, p5: 2 } }, // Luca salta il turno
      { price: 50, cards: { p1: 4, p2: 2, p3: 2, p4: 1, p5: 2 } }, // Luca rientra
      { price: 100, cards: { p1: 1, p2: 2, p3: 1, p4: 2, p5: 0 } }, // Paolo esce, prezzo raddoppia
      { price: 100, cards: { p1: 2, p2: 2, p3: 3, p4: 2, p5: 0 } }, // Giro finale
    ];

    scenarios.forEach((sc, idx) => {
      const pot = Object.values(sc.cards).reduce((s, c) => s + c * sc.price, 0);
      const prizes = calculateDefaultPrizes(pot);

      let state = startLiveRound({
        roundNumber: idx + 1,
        cardPriceCents: sc.price,
        players,
        cardsByPlayerId: sc.cards,
        prizes,
      });
      expect(getLedgerInvariantDelta(state.players, state.round)).toBe(0);

      const activeIds = Object.entries(sc.cards)
        .filter(([, count]) => count > 0)
        .map(([id]) => id);

      // Assegna i 5 premi simulando anche ex-aequo e un Undo intermedio
      for (let pIdx = 0; pIdx < 5; pIdx++) {
        const winners =
          pIdx % 2 === 0 ? [activeIds[0], activeIds[1], activeIds[2]] : [activeIds[pIdx % activeIds.length]];

        state = assignCurrentPrize(state.players, state.round, winners);
        expect(getLedgerInvariantDelta(state.players, state.round)).toBe(0);

        if (pIdx === 2) {
          // Simula falso allarme sulla Quaterna e riassegnazione
          state = undoLastPrize(state.round);
          expect(getLedgerInvariantDelta(state.players, state.round)).toBe(0);

          state = assignCurrentPrize(state.players, state.round, [activeIds[0]]);
          expect(getLedgerInvariantDelta(state.players, state.round)).toBe(0);
        }
      }

      expect(state.round.phase).toBe('COMPLETED');
      players = state.players;
      expect(getLedgerInvariantDelta(players, null)).toBe(0);
    });

    // Verifica chiusura conti finale
    const transfers = calculateSettlement(players);
    const settledBalances = new Map(players.map((p) => [p.id, p.balanceCents]));

    for (const t of transfers) {
      settledBalances.set(t.fromPlayerId, (settledBalances.get(t.fromPlayerId) ?? 0) + t.amountCents);
      settledBalances.set(t.toPlayerId, (settledBalances.get(t.toPlayerId) ?? 0) - t.amountCents);
    }

    // Dopo i bonifici/pagamenti calcolati, tutti devono essere esattamente a 0,00 €
    for (const finalBalance of settledBalances.values()) {
      expect(finalBalance).toBe(0);
    }
  });
});