import type { Cents } from '../domain/types';

const eurFormatter = new Intl.NumberFormat('it-IT', {
  style: 'currency',
  currency: 'EUR',
});

export function formatEuro(cents: Cents): string {
  return eurFormatter.format(cents === 0 ? 0 : cents / 100);
}

export function formatSignedEuro(cents: Cents): string {
  if (cents > 0) return `+${formatEuro(cents)}`;
  return formatEuro(cents);
}