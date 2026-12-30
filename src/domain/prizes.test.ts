import { describe, it, expect } from 'vitest';
import { calculateDefaultPrizes } from './prizes';

describe('calculateDefaultPrizes', () => {
  it('distribuisce 15,00 € (1500 cent) a somma zero con cifre tonde da 0,50 €', () => {
    const prizes = calculateDefaultPrizes(1500);
    const amounts = prizes.map((p) => p.amountCents);
    const total = amounts.reduce((acc, val) => acc + val, 0);

    expect(total).toBe(1500);
    expect(amounts).toEqual([50, 150, 200, 400, 700]); // 0.50€, 1.50€, 2.00€, 4.00€, 7.00€
  });

  it('mantiene la somma esatta e premi crescenti anche su importi dispari (es. 3,73 €)', () => {
    const prizes = calculateDefaultPrizes(373);
    const total = prizes.reduce((acc, p) => acc + p.amountCents, 0);

    expect(total).toBe(373);
    for (let i = 1; i < prizes.length; i++) {
      expect(prizes[i].amountCents).toBeGreaterThanOrEqual(prizes[i - 1].amountCents);
    }
  });

  it('include il Tombolino quando richiesto mantenendo la somma esatta', () => {
  const prizes = calculateDefaultPrizes(1500, { includeTombolino: true });
  expect(prizes).toHaveLength(6);
  expect(prizes[5].key).toBe('tombolino');
  expect(prizes.reduce((s, p) => s + p.amountCents, 0)).toBe(1500);
  expect(prizes[4].amountCents).toBeGreaterThan(prizes[5].amountCents); // Tombola > Tombolino
});
});