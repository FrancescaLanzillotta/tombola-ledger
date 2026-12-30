export type Cents = number;

export type PrizeKey =
  | 'ambo'
  | 'terna'
  | 'quaterna'
  | 'cinquina'
  | 'tombola'
  | 'tombolino';

export interface Player {
  id: string;
  name: string;
  active: boolean;
  balanceCents: Cents;
  lastCardsCount: number;
}

export interface PrizeAllocation {
  key: PrizeKey;
  label: string;
  amountCents: Cents;
  winnerIds: string[];
}

export type RoundPhase = 'SETUP_CARDS' | 'SETUP_PRIZES' | 'LIVE' | 'COMPLETED';

export interface RoundSnapshot {
  players: Player[];
  prizes: PrizeAllocation[];
  currentPrizeIndex: number;
}

export interface ActiveRound {
  roundNumber: number;
  cardPriceCents: Cents;
  cardsByPlayerId: Record<string, number>;
  potCents: Cents;
  phase: RoundPhase;
  prizes: PrizeAllocation[];
  currentPrizeIndex: number;
  undoStack: RoundSnapshot[];
}

export interface SettlementTransfer {
  fromPlayerId: string;
  fromName: string;
  toPlayerId: string;
  toName: string;
  amountCents: Cents;
}