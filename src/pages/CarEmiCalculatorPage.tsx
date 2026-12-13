import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { calculateCarEmi, type PaymentFrequency } from '../utils/emi';
import { useSeo } from '../hooks/useSeo';

function formatCad(amount: number): string {
  return `$${amount.toLocaleString('en-CA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const sanitizeDecimal = (val: string) => val.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
const sanitizeInt = (val: string) => val.replace(/[^0-9]/g, '');

export const CarEmiCalculatorPage: React.FC = () => {
  const [priceInput, setPriceInput] = useState<string>('25000');
  const [tradeInInput, setTradeInInput] = useState<string>('0');
  const [existingLoanInput, setExistingLoanInput] = useState<string>('0');
  const [downInput, setDownInput] = useState<string>('0');
  const [tenureInput, setTenureInput] = useState<string>('60');
  const [taxInput, setTaxInput] = useState<string>('13');
  const [rateInput, setRateInput] = useState<string>('6.99');
  const [frequency, setFrequency] = useState<PaymentFrequency>('monthly');
  const [showSchedule, setShowSchedule] = useState<boolean>(false);

  useSeo({
    title: 'PAYMENT CALCULATOR | Jatin Kapoor Consulting',
    description:
      'Estimate monthly, bi-weekly, or weekly vehicle payments in CAD with trade-in value, existing loan balance, provincial sales tax, and full amortization schedule.',
    canonicalPath: '/emi-calculator',
  });

  const vehiclePrice = Math.max(0, parseFloat(priceInput) || 0);
  const tradeInValue = Math.max(0, parseFloat(tradeInInput) || 0);
  const existingLoanBalance = Math.max(0, parseFloat(existingLoanInput) || 0);
  const downPayment = Math.max(0, parseFloat(downInput) || 0);
  const salesTaxPercent = Math.max(0, parseFloat(taxInput) || 0);
  const interestRate = Math.max(0, parseFloat(rateInput) || 0);
  const tenureMonths = Math.max(1, Math.round(parseFloat(tenureInput) || 1));

  const result = useMemo(
    () =>
      calculateCarEmi(vehiclePrice, downPayment, interestRate, tenureMonths, showSchedule, {
        tradeInValue,
        existingLoanBalance,
        salesTaxPercent,
        frequency,
      }),
    [vehiclePrice, downPayment, interestRate, tenureMonths, showSchedule, tradeInValue, existingLoanBalance, salesTaxPercent, frequency]
  );

  // Donut chart geometry (r = 54, circumference = 2 * pi * 54 ≈ 339.29)
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const principalRatio = result.totalPayment > 0 ? result.principal / result.totalPayment : 1;
  const interestRatio = 1 - principalRatio;
  const principalDash = principalRatio * circumference;
  const interestDash = interestRatio * circumference;
  const principalPct = Math.round(principalRatio * 100);
  const interestPct = 100 - principalPct;

  const freqLabel =
    frequency === 'weekly' ? 'Weekly Payment' : frequency === 'biweekly' ? 'Bi-Weekly Payment' : 'Monthly Payment';
  const freqShort = frequency === 'weekly' ? 'wk' : frequency === 'biweekly' ? '2 wks' : 'mo';

  return (
    <section className="section section-sm">
      <div className="container">
        {/* Header + Frequency Toggle + Reset */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 28,
          }}
        >
          <div>
            <span className="eyebrow" style={{ marginBottom: 6 }}>Auto Financing Estimator · CAD ($)</span>
            <h1 style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.6rem)', margin: 0, textTransform: 'uppercase' }}>
              PAYMENT CALCULATOR
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.82rem' }}
              onClick={() => {
                setPriceInput('25000');
                setTradeInInput('0');
                setExistingLoanInput('0');
                setDownInput('0');
                setTenureInput('60');
                setTaxInput('13');
                setRateInput('6.99');
                setFrequency('monthly');
              }}
            >
              Reset
            </button>

            <div className="segmented" role="group" aria-label="Payment Frequency">
              {([
                { id: 'monthly', label: 'Monthly' },
                { id: 'biweekly', label: 'Bi-Weekly' },
                { id: 'weekly', label: 'Weekly' },
              ] as { id: PaymentFrequency; label: string }[]).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`segmented-btn ${frequency === f.id ? 'active' : ''}`}
                  onClick={() => setFrequency(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-2" style={{ alignItems: 'start', gap: 24 }}>
          {/* Left: Exact 7 Auto Finance Inputs (Same Light UI) */}
          <div className="card" style={{ padding: 30 }}>
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <label className="form-label" htmlFor="emi-price" style={{ margin: 0 }}>Price of your new vehicle</label>
                <span className="tabular" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                  {formatCad(vehiclePrice)}
                </span>
              </div>
              <input
                id="emi-price"
                type="text"
                inputMode="decimal"
                placeholder="Type any vehicle price"
                className="form-control tabular"
                value={priceInput}
                onChange={(e) => setPriceInput(sanitizeDecimal(e.target.value))}
              />
              <input
                type="range"
                aria-label="Price of your new vehicle slider"
                min={5000}
                max={250000}
                step={1}
                className="range-slider"
                value={Math.min(250000, Math.max(5000, vehiclePrice))}
                onChange={(e) => setPriceInput(e.target.value)}
              />
            </div>

            <div className="grid grid-2" style={{ gap: 16 }}>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                  <label className="form-label" htmlFor="emi-tradein" style={{ margin: 0 }}>Value of your trade-in vehicle</label>
                  <span className="tabular" style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                    {formatCad(Math.min(tradeInValue, vehiclePrice))}
                  </span>
                </div>
                <input
                  id="emi-tradein"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  className="form-control tabular"
                  value={tradeInInput}
                  onChange={(e) => setTradeInInput(sanitizeDecimal(e.target.value))}
                />
                <input
                  type="range"
                  aria-label="Value of your trade-in vehicle slider"
                  min={0}
                  max={100000}
                  step={1}
                  className="range-slider"
                  value={Math.min(100000, tradeInValue)}
                  onChange={(e) => setTradeInInput(e.target.value)}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                  <label className="form-label" htmlFor="emi-existing" style={{ margin: 0 }}>Your existing vehicle loan balance</label>
                  <span className="tabular" style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                    {formatCad(existingLoanBalance)}
                  </span>
                </div>
                <input
                  id="emi-existing"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  className="form-control tabular"
                  value={existingLoanInput}
                  onChange={(e) => setExistingLoanInput(sanitizeDecimal(e.target.value))}
                />
                <input
                  type="range"
                  aria-label="Your existing vehicle loan balance slider"
                  min={0}
                  max={100000}
                  step={1}
                  className="range-slider"
                  value={Math.min(100000, existingLoanBalance)}
                  onChange={(e) => setExistingLoanInput(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <label className="form-label" htmlFor="emi-down" style={{ margin: 0 }}>Your down payment</label>
                <span className="tabular" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                  {formatCad(downPayment)}
                </span>
              </div>
              <input
                id="emi-down"
                type="text"
                inputMode="decimal"
                placeholder="0"
                className="form-control tabular"
                value={downInput}
                onChange={(e) => setDownInput(sanitizeDecimal(e.target.value))}
              />
              <input
                type="range"
                aria-label="Your down payment slider"
                min={0}
                max={250000}
                step={1}
                className="range-slider"
                value={Math.min(250000, downPayment)}
                onChange={(e) => setDownInput(e.target.value)}
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <label className="form-label" htmlFor="emi-tenure" style={{ margin: 0 }}>
                  Duration of your loan
                </label>
                <span className="tabular" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                  {tenureMonths} mo ({(tenureMonths / 12).toFixed(1)} yrs)
                </span>
              </div>
              <input
                id="emi-tenure"
                type="text"
                inputMode="numeric"
                placeholder="Type any months (e.g. 60)"
                className="form-control tabular"
                value={tenureInput}
                onChange={(e) => setTenureInput(sanitizeInt(e.target.value))}
              />
              <input
                type="range"
                aria-label="Duration of your loan slider"
                min={12}
                max={96}
                step={1}
                className="range-slider"
                value={Math.min(96, Math.max(12, tenureMonths))}
                onChange={(e) => setTenureInput(e.target.value)}
              />
            </div>

            <div className="grid grid-2" style={{ gap: 16 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                  <label className="form-label" htmlFor="emi-tax" style={{ margin: 0 }}>Provincial sales tax</label>
                  <span className="tabular" style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                    {salesTaxPercent.toFixed(2)}%
                  </span>
                </div>
                <input
                  id="emi-tax"
                  type="text"
                  inputMode="decimal"
                  placeholder="13"
                  className="form-control tabular"
                  value={taxInput}
                  onChange={(e) => setTaxInput(sanitizeDecimal(e.target.value))}
                />
                <input
                  type="range"
                  aria-label="Provincial sales tax slider"
                  min={0}
                  max={18}
                  step={0.01}
                  className="range-slider"
                  value={Math.min(18, salesTaxPercent)}
                  onChange={(e) => setTaxInput(Number(e.target.value).toFixed(2))}
                />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  {[
                    { label: 'AB 5%', val: '5' },
                    { label: 'BC 12%', val: '12' },
                    { label: 'ON 13%', val: '13' },
                    { label: 'QC 14.975%', val: '14.975' },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setTaxInput(p.val)}
                      style={{
                        border: '1px solid var(--orange-border)',
                        background: taxInput === p.val ? 'var(--orange)' : 'var(--orange-soft)',
                        color: taxInput === p.val ? '#fff' : 'var(--orange-hover)',
                        borderRadius: 999,
                        padding: '3px 9px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.16s ease',
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                  <label className="form-label" htmlFor="emi-rate" style={{ margin: 0 }}>Expected interest rate</label>
                  <span className="tabular" style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                    {interestRate.toFixed(2)}%
                  </span>
                </div>
                <input
                  id="emi-rate"
                  type="text"
                  inputMode="decimal"
                  placeholder="6.99"
                  className="form-control tabular"
                  value={rateInput}
                  onChange={(e) => setRateInput(sanitizeDecimal(e.target.value))}
                />
                <input
                  type="range"
                  aria-label="Expected interest rate slider"
                  min={0}
                  max={20}
                  step={0.01}
                  className="range-slider"
                  value={Math.min(20, interestRate)}
                  onChange={(e) => setRateInput(Number(e.target.value).toFixed(2))}
                />
              </div>
            </div>
          </div>

          {/* Right: Summary + Donut Chart + Frequency Comparison */}
          <div className="card card-featured" style={{ padding: 30, position: 'sticky', top: 92 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
              <div>
                <span className="eyebrow" style={{ marginBottom: 6 }}>{freqLabel}</span>
                <div
                  className="tabular"
                  style={{
                    fontSize: 'clamp(2.2rem, 4.2vw, 3rem)',
                    fontWeight: 700,
                    color: 'var(--ink)',
                    letterSpacing: '-0.03em',
                    lineHeight: 1.05,
                  }}
                >
                  {formatCad(result.paymentPerPeriod)}
                  <span style={{ fontSize: '0.92rem', color: 'var(--muted)', fontWeight: 500 }}> / {freqShort}</span>
                </div>
              </div>

              {/* Interactive SVG Donut Chart */}
              <div style={{ position: 'relative', width: 132, height: 132, flexShrink: 0 }}>
                <svg width="132" height="132" viewBox="0 0 132 132" style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx="66" cy="66" r={radius} fill="none" stroke="var(--border)" strokeWidth="12" />
                  <circle
                    cx="66"
                    cy="66"
                    r={radius}
                    fill="none"
                    stroke="var(--ink)"
                    strokeWidth="12"
                    strokeDasharray={`${principalDash} ${circumference}`}
                    style={{ transition: 'stroke-dasharray 0.35s ease' }}
                  />
                  <circle
                    cx="66"
                    cy="66"
                    r={radius}
                    fill="none"
                    stroke="var(--orange)"
                    strokeWidth="12"
                    strokeDasharray={`${interestDash} ${circumference}`}
                    strokeDashoffset={-principalDash}
                    style={{ transition: 'stroke-dasharray 0.35s ease, stroke-dashoffset 0.35s ease' }}
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                  }}
                >
                  <strong className="tabular" style={{ fontSize: '1.05rem', color: 'var(--ink)' }}>{principalPct}%</strong>
                  <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Principal</span>
                </div>
              </div>
            </div>

            {/* Clickable Payment Frequency Comparison Strip */}
            <div className="grid grid-3 tabular" style={{ gap: 10, marginTop: 22 }}>
              {([
                { id: 'monthly', label: 'Monthly', val: result.monthlyEquivalent },
                { id: 'biweekly', label: 'Bi-Weekly', val: result.biweeklyEquivalent },
                { id: 'weekly', label: 'Weekly', val: result.weeklyEquivalent },
              ] as { id: PaymentFrequency; label: string; val: number }[]).map((item) => {
                const isActive = frequency === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFrequency(item.id)}
                    style={{
                      textAlign: 'left',
                      padding: '11px 12px',
                      borderRadius: 10,
                      background: isActive ? 'var(--orange-soft)' : 'rgba(255,255,255,0.88)',
                      border: `1px solid ${isActive ? 'var(--orange)' : 'var(--border)'}`,
                      cursor: 'pointer',
                      fontSize: '0.84rem',
                      transition: 'all 0.18s ease',
                    }}
                  >
                    <div style={{ color: isActive ? 'var(--orange-hover)' : 'var(--muted)', fontWeight: isActive ? 600 : 500 }}>
                      {item.label}
                    </div>
                    <strong style={{ color: 'var(--ink)', fontSize: '0.95rem' }}>{formatCad(item.val)}</strong>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: 16, marginTop: 14, fontSize: '0.78rem', color: 'var(--slate-600)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--ink)' }} />
                Principal ({principalPct}%)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--orange)' }} />
                Interest ({interestPct}%)
              </span>
            </div>

            <div
              className="tabular"
              style={{
                marginTop: 20,
                paddingTop: 18,
                borderTop: '1px solid var(--border)',
                display: 'grid',
                gap: 11,
                fontSize: '0.94rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--slate-600)' }}>Provincial sales tax ({salesTaxPercent.toFixed(2)}%)</span>
                <strong>{formatCad(result.taxAmount)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--slate-600)' }}>Amount Financed ({principalPct}%)</span>
                <strong>{formatCad(result.principal)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--slate-600)' }}>Total Interest ({interestPct}%)</span>
                <strong style={{ color: 'var(--orange-hover)' }}>{formatCad(result.totalInterest)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                <strong>Total Cost of Loan</strong>
                <strong>{formatCad(result.totalPayment)}</strong>
              </div>
            </div>

            <div style={{ marginTop: 22, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowSchedule((s) => !s)}
              >
                {showSchedule ? 'Hide Schedule' : `Repayment Schedule (${result.totalPeriods})`}
              </button>
              <Link to="/book?service=00000000-0000-0000-0000-000000000012" className="btn btn-primary btn-sm">
                Book Cars Consultancy &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Amortization Schedule */}
        {showSchedule && result.schedule.length > 0 && (
          <div className="card" style={{ marginTop: 24 }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: 16 }}>
              Repayment Schedule ({result.schedule.length} {frequency === 'monthly' ? 'Months' : frequency === 'biweekly' ? 'Bi-Weekly Periods' : 'Weeks'})
            </h2>
            <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
              <table className="data-table tabular">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Payment</th>
                    <th>Principal</th>
                    <th>Interest</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {result.schedule.map((row) => (
                    <tr key={row.period}>
                      <td><strong>{row.period}</strong></td>
                      <td>{formatCad(row.payment)}</td>
                      <td>{formatCad(row.principalPaid)}</td>
                      <td>{formatCad(row.interestPaid)}</td>
                      <td>{formatCad(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Direct-Answer Q&A (AEO) */}
        <div className="grid grid-2" style={{ marginTop: 28 }}>
          <div className="card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>How is a vehicle payment calculated?</h2>
            <p style={{ color: 'var(--slate-600)', margin: 0, fontSize: '0.93rem' }}>
              Your financed amount equals Vehicle Price minus Trade-In Value, plus Provincial Sales Tax and Existing Loan
              Balance, minus your Down Payment. Periodic payments are then computed across Monthly (12/yr), Bi-Weekly (26/yr), or Weekly (52/yr) terms.
            </p>
          </div>
          <div className="card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>Does bi-weekly payment save interest?</h2>
            <p style={{ color: 'var(--slate-600)', margin: 0, fontSize: '0.93rem' }}>
              Because bi-weekly schedules make 26 payments per year instead of 12 monthly payments, you reduce the principal
              slightly faster and pay less total interest over the life of the loan.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
