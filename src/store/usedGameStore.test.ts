import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from './useGameStore';

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.getState().resetMatch();
  });

  it('gestisce +/- cartelle, blocca i giocatori inattivi e attiva il Tombolino', () => {
    const store = useGameStore.getState();
    store.addPlayer('Marco');
    store.addPlayer('Giulia');
    store.addPlayer('Luca');

    useGameStore.getState().goToCardSetup();
    const [marco, , luca] = useGameStore.getState().players;

    // Bottoni +1 / -1 su Marco
    useGameStore.getState().adjustPlayerCards(marco.id, 1);
    useGameStore.getState().adjustPlayerCards(marco.id, 1);
    expect(useGameStore.getState().draftCardsByPlayerId[marco.id]).toBe(3);

    // Disattivando Luca, le sue cartelle vanno a 0 e i tasti +1 vengono ignorati
    useGameStore.getState().togglePlayerActive(luca.id);
    expect(useGameStore.getState().draftCardsByPlayerId[luca.id]).toBe(0);
    useGameStore.getState().adjustPlayerCards(luca.id, 1);
    expect(useGameStore.getState().draftCardsByPlayerId[luca.id]).toBe(0);

    // Attiva il Tombolino e genera i 6 premi
    useGameStore.getState().setIncludeTombolino(true);
    useGameStore.getState().proceedToPrizeSetup();

    const state = useGameStore.getState();
    expect(state.screen).toBe('SETUP_PRIZES');
    expect(state.draftPrizes).toHaveLength(6);
    expect(state.draftPrizes[5].key).toBe('tombolino');
  });
});