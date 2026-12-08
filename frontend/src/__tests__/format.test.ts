import { describe, expect, it } from 'vitest';
import { calculatePriceCents, formatCAD } from '../utils/format';

describe('CAD Currency & Pricing Utilities', () => {
  it('formats integer cents into CAD dollar strings', () => {
    expect(formatCAD(5000)).toBe('$50.00');
    expect(formatCAD(10000)).toBe('$100.00');
    expect(formatCAD(15000)).toBe('$150.00');
    expect(formatCAD(20000)).toBe('$200.00');
  });

  it('scales consultation price proportionally by duration', () => {
    expect(calculatePriceCents(15000, 60, 60)).toBe(15000);
    expect(calculatePriceCents(15000, 60, 30)).toBe(7500);
    expect(calculatePriceCents(15000, 60, 90)).toBe(22500);
  });
});
