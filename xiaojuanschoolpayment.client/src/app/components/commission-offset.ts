import { CommissionAccountsDTO } from '../../interfaces/money.dto';

/** A school's 在校佣金 that can pay a school fee in one currency (2026-12-04); the order's own school comes first. */
export interface CommissionOffsetOption {
  holder: string;
  remaining: number;
  /** The order's own school; otherwise that school pays another school for us (代付). */
  own: boolean;
}

export function commissionOffsetOptions(data: CommissionAccountsDTO | null, currency: string, schoolName: string | null | undefined): CommissionOffsetOption[] {
  return (data?.accounts ?? [])
    .filter((account) => account.currencyCode === currency && account.remaining > 0)
    .map((account) => ({ holder: account.holder, remaining: account.remaining, own: account.holder === schoolName }))
    .sort((a, b) => Number(b.own) - Number(a.own) || b.remaining - a.remaining);
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
