import type { Cents, PrizeAllocation, PrizeKey } from './types';

interface PrizeWeight {
  key: PrizeKey;
  label: string;
  weight: number;
}

const STANDARD_PRIZES: PrizeWeight[] = [
  { key: 'ambo', label: 'Ambo', weight: 0.05 },
  { key: 'terna', label: 'Terna', weight: 0.10 },
  { key: 'quaterna', label: 'Quaterna', weight: 0.15 },
  { key: 'cinquina', label: 'Cinquina', weight: 0.25 },
  { key: 'tombola', label: 'Tombola', weight: 0.45 },
];

const PRIZES_WITH_TOMBOLINO: PrizeWeight[] = [
  { key: 'ambo', label: 'Ambo', weight: 0.05 },
  { key: 'terna', label: 'Terna', weight: 0.10 },
  { key: 'quaterna', label: 'Quaterna', weight: 0.15 },
  { key: 'cinquina', label: 'Cinquina', weight: 0.20 },
  { key: 'tombola', label: 'Tombola', weight: 0.40 },
  { key: 'tombolino', label: 'Tombolino', weight: 0.10 },
];

export interface PrizeCalculationOptions {
  includeTombolino?: boolean;
}

export function calculateDefaultPrizes(
  potCents: Cents,
  options: PrizeCalculationOptions = {}
): PrizeAllocation[] {
  if (!Number.isInteger(potCents) || potCents <= 0) {
    throw new Error('Il montepremi deve essere un intero positivo in centesimi.');
  }

  const template = options.includeTombolino ? PRIZES_WITH_TOMBOLINO : STANDARD_PRIZES;
  const minWeight = Math.min(...template.map((p) => p.weight));
  const candidateSteps = [50, 10, 5, 1];
  const step =
    candidateSteps.find((s) => Math.floor((potCents * minWeight) / s) >= 1) ?? 1;

  const drafts = template.map((p, index) => {
    const exact = potCents * p.weight;
    const floored = Math.floor(exact / step) * step;
    return {
      ...p,
      index,
      amountCents: floored,
      remainder: exact - floored,
    };
  });

  const allocated = drafts.reduce((sum, p) => sum + p.amountCents, 0);
  const leftover = potCents - allocated;
  const blocksToDistribute = Math.floor(leftover / step);
  const subStepResidual = leftover % step;

  // A parità di resto frazionario, premia il premio con peso maggiore (es. Tombola prima di Tombolino)
  const byRemainder = [...drafts].sort(
    (a, b) =>
      b.remainder - a.remainder || b.weight - a.weight || b.index - a.index
  );

  for (let i = 0; i < blocksToDistribute; i++) {
    byRemainder[i % byRemainder.length].amountCents += step;
  }

  // Eventuali centesimi non divisibili per lo scalino vanno sulla Tombola
  const tombolaDraft =
    drafts.find((d) => d.key === 'tombola') ?? drafts[drafts.length - 1];
  tombolaDraft.amountCents += subStepResidual;

  return drafts.map(({ key, label, amountCents }) => ({
    key,
    label,
    amountCents,
    winnerIds: [],
  }));
}