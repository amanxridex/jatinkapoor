import { describe, expect, it } from 'vitest';
import { calculateCarEmi } from '../utils/emi';

describe('Car Payment Calculator', () => {
  it('computes accurate monthly payment, total interest, and zero ending balance', () => {
    const res = calculateCarEmi(45000, 9000, 6.5, 60);
    expect(res.principal).toBe(36000);
    expect(res.paymentPerPeriod).toBeCloseTo(704.38, 1);
    expect(res.totalInterest).toBeGreaterThan(6000);
    expect(res.schedule).toHaveLength(60);
    expect(res.schedule[59].balance).toBe(0);
  });

  it('handles 0% interest rate cleanly', () => {
    const res = calculateCarEmi(24000, 0, 0, 24);
    expect(res.paymentPerPeriod).toBe(1000);
    expect(res.totalInterest).toBe(0);
    expect(res.totalPayment).toBe(24000);
  });

  it('supports trade-in, existing loan balance, provincial sales tax, and bi-weekly frequency', () => {
    const res = calculateCarEmi(40000, 5000, 6.99, 60, false, {
      tradeInValue: 10000,
      existingLoanBalance: 2000,
      salesTaxPercent: 13,
      frequency: 'biweekly',
    });
    // Taxable = 30,000; Tax = 3,900; Principal = 33,900 + 2,000 - 5,000 = 30,900
    expect(res.taxAmount).toBeCloseTo(3900, 2);
    expect(res.principal).toBeCloseTo(30900, 2);
    expect(res.biweeklyEquivalent).toBeGreaterThan(200);
    expect(res.biweeklyEquivalent).toBeLessThan(res.monthlyEquivalent);
  });

  it('matches Scotiabank Auto Loan Payment Calculator exact cent-for-cent values', () => {
    // Scotiabank case: cp=25000, tia=0, lo=0, dp=15053, cl=96, tr=13, ir=2.99
    const monthly = calculateCarEmi(25000, 15053, 2.99, 96, false, {
      tradeInValue: 0,
      existingLoanBalance: 0,
      salesTaxPercent: 13,
      frequency: 'monthly',
    });
    expect(monthly.principal).toBeCloseTo(13197.0, 2);
    expect(monthly.monthlyEquivalent).toBeCloseTo(154.74, 2);
    expect(monthly.biweeklyEquivalent).toBeCloseTo(71.37, 2);
    expect(monthly.weeklyEquivalent).toBeCloseTo(35.68, 2);
    expect(monthly.totalInterest).toBeCloseTo(1657.58, 2);

    // Non-multiple-of-6 months (40 months) uses exact unrounded nper = cl * period / 12
    const fortyBiweekly = calculateCarEmi(25000, 0, 6.99, 40, false, {
      salesTaxPercent: 13,
      frequency: 'biweekly',
    });
    expect(fortyBiweekly.biweeklyEquivalent).toBeCloseTo(365.85, 2);
  });
});
