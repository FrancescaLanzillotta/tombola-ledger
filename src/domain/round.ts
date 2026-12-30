import type {
  ActiveRound,
  Cents,
  Player,
  PrizeAllocation,
  RoundSnapshot,
} from './types';

export function validatePrizes(
  potCents: Cents,
  prizes: PrizeAllocation[]
): { valid: boolean; diffCents: Cents } {
  const allocated = prizes.reduce((sum, p) => sum + p.amountCents, 0);
  const diffCents = potCents - allocated;
  const allNonNegative = prizes.every(
    (p) => Number.isInteger(p.amountCents) && p.amountCents >= 0
  );

  return {
    valid: prizes.length > 0 && diffCents === 0 && allNonNegative,
    diffCents, // > 0: ancora da assegnare | < 0: sforamento rispetto al montepremi
  };
}

export function balanceRemainderOnLastPrize(
  potCents: Cents,
  prizes: PrizeAllocation[]
): PrizeAllocation[] {
  if (prizes.length === 0) {
    throw new Error('Nessun premio configurato.');
  }

  const tombolaIdx = prizes.findIndex((p) => p.key === 'tombola');
  const targetIdx = tombolaIdx !== -1 ? tombolaIdx : prizes.length - 1;

  const othersSum = prizes.reduce(
    (sum, p, idx) => (idx === targetIdx ? sum : sum + p.amountCents),
    0
  );
  const targetAmount = potCents - othersSum;

  if (targetAmount < 0) {
    throw new Error(
      'Gli altri premi superano già il montepremi complessivo.'
    );
  }

  return prizes.map((p, idx) =>
    idx === targetIdx ? { ...p, amountCents: targetAmount } : { ...p }
  );
}

export interface StartRoundInput {
  roundNumber: number;
  cardPriceCents: Cents;
  players: Player[];
  cardsByPlayerId: Record<string, number>;
  prizes: PrizeAllocation[];
}

export function startLiveRound(input: StartRoundInput): {
  players: Player[];
  round: ActiveRound;
} {
  const { roundNumber, cardPriceCents, players, cardsByPlayerId, prizes } = input;

  if (!Number.isInteger(cardPriceCents) || cardPriceCents <= 0) {
    throw new Error('Il prezzo della cartella deve essere un intero positivo.');
  }

  const totalCards = players.reduce((sum, p) => {
    const count = cardsByPlayerId[p.id] ?? 0;
    if (!Number.isInteger(count) || count < 0) {
      throw new Error(`Numero di cartelle non valido per ${p.name}.`);
    }
    return sum + count;
  }, 0);

  if (totalCards === 0) {
    throw new Error('Serve almeno una cartella acquistata per avviare il turno.');
  }

  const potCents = totalCards * cardPriceCents;
  const validation = validatePrizes(potCents, prizes);
  if (!validation.valid) {
    throw new Error(
      `La somma dei premi non coincide col montepremi (scarto: ${validation.diffCents} cent).`
    );
  }

  const updatedPlayers = players.map((p) => {
    const cards = cardsByPlayerId[p.id] ?? 0;
    if (cards === 0) {
      return { ...p, active: false };
    }
    return {
      ...p,
      active: true,
      balanceCents: p.balanceCents - cards * cardPriceCents,
      lastCardsCount: cards,
    };
  });

  const round: ActiveRound = {
    roundNumber,
    cardPriceCents,
    cardsByPlayerId: { ...cardsByPlayerId },
    potCents,
    phase: 'LIVE',
    prizes: prizes.map((pr) => ({ ...pr, winnerIds: [] })),
    currentPrizeIndex: 0,
    undoStack: [],
  };

  return { players: updatedPlayers, round };
}

export function assignCurrentPrize(
  players: Player[],
  round: ActiveRound,
  winnerIds: string[]
): { players: Player[]; round: ActiveRound } {
  if (round.phase !== 'LIVE') {
    throw new Error('Il turno non è in fase LIVE.');
  }

  const uniqueWinners = Array.from(new Set(winnerIds));
  if (uniqueWinners.length === 0) {
    throw new Error('Seleziona almeno un vincitore.');
  }

  for (const id of uniqueWinners) {
    const cards = round.cardsByPlayerId[id] ?? 0;
    if (cards <= 0) {
      throw new Error('Un giocatore senza cartelle nel turno non può vincere premi.');
    }
  }

  const snapshot: RoundSnapshot = {
    players: players.map((p) => ({ ...p })),
    prizes: round.prizes.map((pr) => ({ ...pr, winnerIds: [...pr.winnerIds] })),
    currentPrizeIndex: round.currentPrizeIndex,
  };

  const prize = round.prizes[round.currentPrizeIndex];
  const baseShare = Math.floor(prize.amountCents / uniqueWinners.length);
  const remainder = prize.amountCents % uniqueWinners.length;
  const isLastPrize = round.currentPrizeIndex === round.prizes.length - 1;

  // Mappa quanto spetta a ciascun vincitore
  const payoutByPlayerId = new Map<string, Cents>();
  uniqueWinners.forEach((id, idx) => {
    const extraCent = isLastPrize && idx < remainder ? 1 : 0;
    payoutByPlayerId.set(id, baseShare + extraCent);
  });

  const updatedPlayers = players.map((p) => {
    const payout = payoutByPlayerId.get(p.id) ?? 0;
    return payout > 0 ? { ...p, balanceCents: p.balanceCents + payout } : p;
  });

  const tombolaIdx = round.prizes.findIndex((pr) => pr.key === 'tombola');
  const lastIdx =
  tombolaIdx > round.currentPrizeIndex ? tombolaIdx : round.prizes.length - 1;
  const updatedPrizes = round.prizes.map((pr, idx) => {
    if (idx === round.currentPrizeIndex) {
      return { ...pr, winnerIds: uniqueWinners };
    }
    if (!isLastPrize && idx === lastIdx && remainder > 0) {
      return { ...pr, amountCents: pr.amountCents + remainder };
    }
    return pr;
  });

  const nextIndex = round.currentPrizeIndex + 1;
  const completed = nextIndex >= round.prizes.length;

  return {
    players: updatedPlayers,
    round: {
      ...round,
      prizes: updatedPrizes,
      currentPrizeIndex: nextIndex,
      phase: completed ? 'COMPLETED' : 'LIVE',
      undoStack: [...round.undoStack, snapshot],
    },
  };
}

export function undoLastPrize(round: ActiveRound): {
  players: Player[];
  round: ActiveRound;
} {
  if (round.undoStack.length === 0) {
    throw new Error('Nessuna assegnazione da annullare in questo turno.');
  }

  const lastSnapshot = round.undoStack[round.undoStack.length - 1];

  return {
    players: lastSnapshot.players.map((p) => ({ ...p })),
    round: {
      ...round,
      prizes: lastSnapshot.prizes.map((pr) => ({
        ...pr,
        winnerIds: [...pr.winnerIds],
      })),
      currentPrizeIndex: lastSnapshot.currentPrizeIndex,
      phase: 'LIVE',
      undoStack: round.undoStack.slice(0, -1),
    },
  };
}

export function getLedgerInvariantDelta(
  players: Player[],
  round: ActiveRound | null
): Cents {
  const playersSum = players.reduce((sum, p) => sum + p.balanceCents, 0);
  const unclaimedPrizesSum =
    round && round.phase === 'LIVE'
      ? round.prizes
          .slice(round.currentPrizeIndex)
          .reduce((sum, pr) => sum + pr.amountCents, 0)
      : 0;

  const total = playersSum + unclaimedPrizesSum;
  return total === 0 ? 0 : total;
}