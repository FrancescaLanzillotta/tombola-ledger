import type { Player, SettlementTransfer } from '../domain/types';
import { formatEuro, formatSignedEuro } from './format';

export function buildSettlementMessage(
  players: Player[],
  transfers: SettlementTransfer[],
  roundsPlayed: number
): string {
  const sorted = [...players].sort((a, b) => b.balanceCents - a.balanceCents);

  const lines: string[] = [
    `*Tombola Ledger - Riepilogo (${roundsPlayed} ${roundsPlayed === 1 ? 'turno' : 'turni'})*`,
    '',
    '*Classifica Saldi:*',
    ...sorted.map((p) => `• ${p.name}: ${formatSignedEuro(p.balanceCents)}`),
    '',
    '*Regola i Conti:*',
  ];

  if (transfers.length === 0) {
    lines.push('• Nessun pagamento necessario (tutti in pareggio)');
  } else {
    for (const t of transfers) {
      lines.push(`• ${t.fromName} → ${t.toName}: *${formatEuro(t.amountCents)}*`);
    }
  }

  return lines.join('\n');
}