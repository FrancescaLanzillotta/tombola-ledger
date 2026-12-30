import type { Cents, Player, SettlementTransfer } from './types';

interface BalanceNode {
  id: string;
  name: string;
  amountCents: Cents;
}

export function calculateSettlement(players: Player[]): SettlementTransfer[] {
  const totalBalance = players.reduce((sum, p) => sum + p.balanceCents, 0);
  if (totalBalance !== 0) {
    throw new Error(
      `Impossibile chiudere i conti: la somma dei saldi non è zero (${totalBalance} cent).`
    );
  }

  const debtors: BalanceNode[] = players
    .filter((p) => p.balanceCents < 0)
    .map((p) => ({ id: p.id, name: p.name, amountCents: -p.balanceCents }));

  const creditors: BalanceNode[] = players
    .filter((p) => p.balanceCents > 0)
    .map((p) => ({ id: p.id, name: p.name, amountCents: p.balanceCents }));

  const transfers: SettlementTransfer[] = [];

  while (debtors.length > 0 && creditors.length > 0) {
    debtors.sort((a, b) => b.amountCents - a.amountCents || a.name.localeCompare(b.name));
    creditors.sort((a, b) => b.amountCents - a.amountCents || a.name.localeCompare(b.name));

    const debtor = debtors[0];
    const creditor = creditors[0];
    const amount = Math.min(debtor.amountCents, creditor.amountCents);

    transfers.push({
      fromPlayerId: debtor.id,
      fromName: debtor.name,
      toPlayerId: creditor.id,
      toName: creditor.name,
      amountCents: amount,
    });

    debtor.amountCents -= amount;
    creditor.amountCents -= amount;

    if (debtor.amountCents === 0) debtors.shift();
    if (creditor.amountCents === 0) creditors.shift();
  }

  return transfers;
}