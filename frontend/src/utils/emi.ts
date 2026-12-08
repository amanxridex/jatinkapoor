export type PaymentFrequency = 'monthly' | 'biweekly' | 'weekly';

export interface EmiScheduleRow {
  period: number;
  payment: number;
  principalPaid: number;
  interestPaid: number;
  balance: number;
}

export interface EmiResult {
  taxAmount: number;
  principal: number;
  paymentPerPeriod: number;
  monthlyEquivalent: number;
  biweeklyEquivalent: number;
  weeklyEquivalent: number;
  totalInterest: number;
  totalPayment: number;
  totalPeriods: number;
  schedule: EmiScheduleRow[];
}

function computePeriodicPayment(principal: number, annualRatePercent: number, periodsPerYear: number, months: number): number {
  const nper = (months * periodsPerYear) / 12;
  if (principal <= 0 || nper <= 0) return 0;
  const r = Math.max(0, annualRatePercent) / 100 / periodsPerYear;
  if (r === 0) return principal / nper;
  return principal * (r + r / (Math.pow(1 + r, nper) - 1));
}

export function calculateCarEmi(
  vehiclePrice: number,
  downPayment: number,
  annualRatePercent: number,
  tenureMonths: number,
  includeSchedule = true,
  options?: {
    tradeInValue?: number;
    existingLoanBalance?: number;
    salesTaxPercent?: number;
    frequency?: PaymentFrequency;
  }
): EmiResult {
  const safePrice = Math.max(0, Number.isFinite(vehiclePrice) ? vehiclePrice : 0);
  const safeTradeIn = Math.max(0, Number.isFinite(options?.tradeInValue) ? (options?.tradeInValue ?? 0) : 0);
  const safeExistingLoan = Math.max(0, Number.isFinite(options?.existingLoanBalance) ? (options?.existingLoanBalance ?? 0) : 0);
  const safeTaxPct = Math.max(0, Number.isFinite(options?.salesTaxPercent) ? (options?.salesTaxPercent ?? 0) : 0);
  const safeDown = Math.max(0, Number.isFinite(downPayment) ? downPayment : 0);
  const safeRate = Math.max(0, Number.isFinite(annualRatePercent) ? annualRatePercent : 0);
  const months = Math.max(1, Math.round(Number.isFinite(tenureMonths) ? tenureMonths : 1));
  const frequency: PaymentFrequency = options?.frequency || 'monthly';

  const taxableAmount = Math.max(0, safePrice - safeTradeIn);
  const taxAmount = taxableAmount * (safeTaxPct / 100);
  const principal = Math.max(0, safePrice - safeTradeIn + taxAmount + safeExistingLoan - safeDown);

  const monthlyEquivalent = computePeriodicPayment(principal, safeRate, 12, months);
  const biweeklyEquivalent = computePeriodicPayment(principal, safeRate, 26, months);
  const weeklyEquivalent = computePeriodicPayment(principal, safeRate, 52, months);

  const periodsPerYear = frequency === 'weekly' ? 52 : frequency === 'biweekly' ? 26 : 12;
  const exactPeriods = (months * periodsPerYear) / 12;
  const totalPeriods = frequency === 'monthly' ? months : Math.max(1, Math.round(exactPeriods));
  const paymentPerPeriod =
    frequency === 'weekly'
      ? weeklyEquivalent
      : frequency === 'biweekly'
      ? biweeklyEquivalent
      : monthlyEquivalent;

  const totalPayment = paymentPerPeriod * exactPeriods;
  const totalInterest = safeRate > 0 ? Math.max(0, totalPayment - principal) : 0;

  if (!includeSchedule || principal === 0) {
    return {
      taxAmount,
      principal,
      paymentPerPeriod,
      monthlyEquivalent,
      biweeklyEquivalent,
      weeklyEquivalent,
      totalInterest,
      totalPayment,
      totalPeriods,
      schedule: [],
    };
  }

  const periodRate = safeRate / 100 / periodsPerYear;
  const schedule: EmiScheduleRow[] = [];
  let balance = principal;

  for (let p = 1; p <= totalPeriods; p++) {
    const interestPaid = balance * periodRate;
    let principalPaid = paymentPerPeriod - interestPaid;
    if (p === totalPeriods || principalPaid > balance) {
      principalPaid = balance;
    }
    balance = Math.max(0, balance - principalPaid);

    schedule.push({
      period: p,
      payment: paymentPerPeriod,
      principalPaid,
      interestPaid,
      balance,
    });
  }

  return {
    taxAmount,
    principal,
    paymentPerPeriod,
    monthlyEquivalent,
    biweeklyEquivalent,
    weeklyEquivalent,
    totalInterest,
    totalPayment,
    totalPeriods,
    schedule,
  };
}
