import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { calculateDefaultPrizes } from '../domain/prizes';
import {
  assignCurrentPrize,
  balanceRemainderOnLastPrize,
  startLiveRound,
  undoLastPrize,
} from '../domain/round';
import type {
  ActiveRound,
  Cents,
  Player,
  PrizeAllocation,
  PrizeKey,
} from '../domain/types';

export type AppScreen =
  | 'LOBBY'
  | 'SETUP_CARDS'
  | 'SETUP_PRIZES'
  | 'LIVE'
  | 'SUMMARY';

export type CompletedRound = Omit<ActiveRound, 'undoStack'>;

interface GameStoreState {
  screen: AppScreen;
  players: Player[];
  roundNumber: number;
  draftCardPriceCents: Cents;
  includeTombolino: boolean;
  draftCardsByPlayerId: Record<string, number>;
  draftPrizes: PrizeAllocation[];
  activeRound: ActiveRound | null;
  completedRounds: CompletedRound[];

  // Azioni Lobby & Giocatori
  addPlayer: (name: string) => void;
  removePlayer: (playerId: string) => void;
  togglePlayerActive: (playerId: string) => void;
  goToCardSetup: () => void;

  // Azioni Setup Turno (Cartelle & Premi)
  setDraftCardPrice: (priceCents: Cents) => void;
  setIncludeTombolino: (include: boolean) => void;
  adjustPlayerCards: (playerId: string, delta: number) => void;
  proceedToPrizeSetup: () => void;
  backToCardSetup: () => void;
  adjustDraftPrize: (key: PrizeKey, deltaCents: Cents) => void;
  setDraftPrizeAmount: (key: PrizeKey, amountCents: Cents) => void;
  balanceDraftPrizes: () => void;
  confirmAndStartRound: () => void;

  // Azioni Gioco Live & Fine Turno
  assignPrize: (winnerIds: string[]) => void;
  undoPrize: () => void;
  prepareNextRound: () => void;
  resetMatch: (options?: { keepPlayers?: boolean }) => void;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// Evita errori su localStorage quando Vitest gira in ambiente Node
const safeStorage = createJSONStorage(() => {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  const memory = new Map<string, string>();
  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => {
      memory.set(key, value);
    },
    removeItem: (key) => {
      memory.delete(key);
    },
  };
});

export function computeDraftPotCents(
  players: Player[],
  draftCardsByPlayerId: Record<string, number>,
  cardPriceCents: Cents
): Cents {
  const totalCards = players.reduce((sum, p) => {
    if (!p.active) return sum;
    return sum + (draftCardsByPlayerId[p.id] ?? 0);
  }, 0);
  return totalCards * cardPriceCents;
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      screen: 'LOBBY',
      players: [],
      roundNumber: 1,
      draftCardPriceCents: 50,
      includeTombolino: false,
      draftCardsByPlayerId: {},
      draftPrizes: [],
      activeRound: null,
      completedRounds: [],

      addPlayer: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const id = generateId();

        set((state) => ({
          players: [
            ...state.players,
            {
              id,
              name: trimmed,
              active: true,
              balanceCents: 0,
              lastCardsCount: 1,
            },
          ],
          draftCardsByPlayerId: {
            ...state.draftCardsByPlayerId,
            [id]: 1,
          },
        }));
      },

      removePlayer: (playerId) =>
        set((state) => {
          // Protezione contabile: non rimuovere giocatori a partita già avviata o con saldo != 0
          const target = state.players.find((p) => p.id === playerId);
          if (
            !target ||
            target.balanceCents !== 0 ||
            state.completedRounds.length > 0 ||
            state.activeRound !== null
          ) {
            return state;
          }

          const nextDraftCards = { ...state.draftCardsByPlayerId };
          delete nextDraftCards[playerId];

          return {
            players: state.players.filter((p) => p.id !== playerId),
            draftCardsByPlayerId: nextDraftCards,
          };
        }),

      togglePlayerActive: (playerId) =>
        set((state) => {
          const target = state.players.find((p) => p.id === playerId);
          if (!target) return state;

          const nextActive = !target.active;
          return {
            players: state.players.map((p) =>
              p.id === playerId ? { ...p, active: nextActive } : p
            ),
            draftCardsByPlayerId: {
              ...state.draftCardsByPlayerId,
              [playerId]: nextActive ? Math.max(1, target.lastCardsCount) : 0,
            },
          };
        }),

      goToCardSetup: () =>
        set((state) => {
          if (state.players.length < 2) return state;

          const draftCards: Record<string, number> = {};
          for (const p of state.players) {
            draftCards[p.id] = p.active ? Math.max(1, p.lastCardsCount) : 0;
          }

          return {
            screen: 'SETUP_CARDS',
            draftCardsByPlayerId: draftCards,
          };
        }),

      setDraftCardPrice: (priceCents) => {
        if (!Number.isInteger(priceCents) || priceCents <= 0) return;
        set({ draftCardPriceCents: priceCents });
      },

      setIncludeTombolino: (include) => set({ includeTombolino: include }),

      adjustPlayerCards: (playerId, delta) =>
        set((state) => {
          const player = state.players.find((p) => p.id === playerId);
          // I giocatori non attivi non possono essere modificati/selezionati
          if (!player || !player.active) return state;

          const current = state.draftCardsByPlayerId[playerId] ?? 0;
          const nextCount = Math.max(0, current + delta);

          return {
            draftCardsByPlayerId: {
              ...state.draftCardsByPlayerId,
              [playerId]: nextCount,
            },
          };
        }),

      proceedToPrizeSetup: () => {
        const state = get();
        const potCents = computeDraftPotCents(
          state.players,
          state.draftCardsByPlayerId,
          state.draftCardPriceCents
        );
        if (potCents <= 0) return;

        const prizes = calculateDefaultPrizes(potCents, {
          includeTombolino: state.includeTombolino,
        });

        set({
          draftPrizes: prizes,
          screen: 'SETUP_PRIZES',
        });
      },

      backToCardSetup: () => set({ screen: 'SETUP_CARDS' }),

      adjustDraftPrize: (key, deltaCents) =>
        set((state) => ({
          draftPrizes: state.draftPrizes.map((p) =>
            p.key === key
              ? { ...p, amountCents: Math.max(0, p.amountCents + deltaCents) }
              : p
          ),
        })),

      setDraftPrizeAmount: (key, amountCents) => {
        if (!Number.isInteger(amountCents) || amountCents < 0) return;
        set((state) => ({
          draftPrizes: state.draftPrizes.map((p) =>
            p.key === key ? { ...p, amountCents } : p
          ),
        }));
      },

      balanceDraftPrizes: () => {
        const state = get();
        const potCents = computeDraftPotCents(
          state.players,
          state.draftCardsByPlayerId,
          state.draftCardPriceCents
        );
        const balanced = balanceRemainderOnLastPrize(potCents, state.draftPrizes);
        set({ draftPrizes: balanced });
      },

      confirmAndStartRound: () => {
        const state = get();
        // I giocatori non attivi entrano nel turno con 0 cartelle
        const effectiveCards: Record<string, number> = {};
        for (const p of state.players) {
          effectiveCards[p.id] = p.active
            ? (state.draftCardsByPlayerId[p.id] ?? 0)
            : 0;
        }

        const result = startLiveRound({
          roundNumber: state.roundNumber,
          cardPriceCents: state.draftCardPriceCents,
          players: state.players,
          cardsByPlayerId: effectiveCards,
          prizes: state.draftPrizes,
        });

        set({
          players: result.players,
          activeRound: result.round,
          screen: 'LIVE',
        });
      },

      assignPrize: (winnerIds) => {
        const state = get();
        if (!state.activeRound) return;

        const result = assignCurrentPrize(
          state.players,
          state.activeRound,
          winnerIds
        );

        set({
          players: result.players,
          activeRound: result.round,
          screen: result.round.phase === 'COMPLETED' ? 'SUMMARY' : 'LIVE',
        });
      },

      undoPrize: () => {
        const state = get();
        if (!state.activeRound || state.activeRound.undoStack.length === 0) {
          return;
        }

        const restored = undoLastPrize(state.activeRound);
        set({
          players: restored.players,
          activeRound: restored.round,
          screen: 'LIVE',
        });
      },

      prepareNextRound: () =>
        set((state) => {
            const nextHistory = [...state.completedRounds];
            if (state.activeRound && state.activeRound.phase === 'COMPLETED') {
            const {
                roundNumber,
                cardPriceCents,
                cardsByPlayerId,
                potCents,
                phase,
                prizes,
                currentPrizeIndex,
            } = state.activeRound;

            nextHistory.push({
                roundNumber,
                cardPriceCents,
                cardsByPlayerId,
                potCents,
                phase,
                prizes,
                currentPrizeIndex,
            });
            }

            const nextDraftCards: Record<string, number> = {};
            for (const p of state.players) {
            nextDraftCards[p.id] = p.active ? Math.max(1, p.lastCardsCount) : 0;
            }

            return {
            completedRounds: nextHistory,
            activeRound: null,
            roundNumber: state.roundNumber + 1,
            draftCardsByPlayerId: nextDraftCards,
            draftPrizes: [],
            screen: 'SETUP_CARDS',
            };
        }),

      resetMatch: (options) =>
        set((state) => {
          if (options?.keepPlayers && state.players.length >= 2) {
            const resetPlayers = state.players.map((p) => ({
              ...p,
              active: true,
              balanceCents: 0,
              lastCardsCount: 1,
            }));
            const draftCards: Record<string, number> = {};
            for (const p of resetPlayers) {
              draftCards[p.id] = 1;
            }
            return {
              screen: 'SETUP_CARDS',
              players: resetPlayers,
              roundNumber: 1,
              draftCardsByPlayerId: draftCards,
              draftPrizes: [],
              activeRound: null,
              completedRounds: [],
            };
          }

          return {
            screen: 'LOBBY',
            players: [],
            roundNumber: 1,
            draftCardPriceCents: 50,
            includeTombolino: false,
            draftCardsByPlayerId: {},
            draftPrizes: [],
            activeRound: null,
            completedRounds: [],
          };
        }),
    }),
    {
      name: 'tombola-ledger-storage',
      version: 1,
      storage: safeStorage,
    }
  )
);