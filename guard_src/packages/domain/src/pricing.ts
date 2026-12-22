export interface ReleaseFeeParams {
  minKobo: number;
  perDayKobo: number;
  maxKobo: number;
}

/** ₦2,000 minimum, ₦100 per locked day, ₦50,000 cap. Shared by the server and the popup quote. */
export const DEFAULT_RELEASE_FEE: ReleaseFeeParams = { minKobo: 200_000, perDayKobo: 10_000, maxKobo: 5_000_000 };

export function computeReleaseFeeKobo(
  startsAt: Date,
  endsAt: Date,
  params: ReleaseFeeParams = DEFAULT_RELEASE_FEE,
): number {
  const days = Math.max(1, Math.ceil((endsAt.getTime() - startsAt.getTime()) / 86_400_000));
  return Math.min(params.maxKobo, Math.max(params.minKobo, days * params.perDayKobo));
}
