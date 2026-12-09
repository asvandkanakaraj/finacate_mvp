import React, { useState } from 'react';
import type { InteractivePracticeConfig } from '../../types/finacate';
import { Badge, formatINR } from '../ui/DesignSystem';

export const InteractivePracticeWidget: React.FC<{
  config: InteractivePracticeConfig;
}> = ({ config }) => {
  // 1. Budget Allocator (50/30/20)
  const [needsPct, setNeedsPct] = useState(50);
  const [wantsPct, setWantsPct] = useState(30);
  const [savingsPct, setSavingsPct] = useState(20);

  // 2. Emergency Fund Calculator
  const [essentialMonthly, setEssentialMonthly] = useState(14000);
  const [bufferMonths, setBufferMonths] = useState(4);
  const [monthlySaveRate, setMonthlySaveRate] = useState(4000);

  // 3. Interest / Inflation Comparer
  const [principal] = useState(50000);
  const [annualRate, setAnnualRate] = useState(8);
  const [inflationRate, setInflationRate] = useState(6);
  const [years, setYears] = useState(5);

  // 4. Risk / Horizon Matcher
  const [selectedHorizon, setSelectedHorizon] = useState<'short' | 'medium' | 'long'>('long');

  // 5. Mini SIP Sandbox
  const [sipMonthly, setSipMonthly] = useState(2500);
  const [sipYears, setSipYears] = useState(6);

  // 6. Expense Classifier / Surplus Tuner
  const [deliveryCut, setDeliveryCut] = useState(true);
  const [unusedSubsCut, setUnusedSubsCut] = useState(true);
  const [upiCapSet, setUpiCapSet] = useState(false);

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-[#111827]">{config.prompt}</p>
        <Badge tone="teal">Interactive Sandbox</Badge>
      </div>

      {config.type === 'budget_allocator' && (
        <div className="space-y-4">
          {[
            { label: 'Essential Needs', val: needsPct, set: setNeedsPct },
            { label: 'Discretionary Wants', val: wantsPct, set: setWantsPct },
            { label: 'Savings & Future Goals', val: savingsPct, set: setSavingsPct },
          ].map((row) => (
            <div key={row.label}>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-[#364152]">{row.label}</span>
                <span className="text-[#111827] tabular-nums">
                  {row.val}% ({formatINR((24000 * row.val) / 100)}/mo)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={5}
                value={row.val}
                onChange={(e) => row.set(Number(e.target.value))}
                className="w-full accent-[#078A84] cursor-pointer"
              />
            </div>
          ))}
          <div className="p-3 rounded-xl bg-white border border-[#D9E2E1] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#364152]">
              Total Allocated:{' '}
              <strong
                className={
                  needsPct + wantsPct + savingsPct === 100
                    ? 'text-[#047857]'
                    : 'text-[#B91C1C]'
                }
              >
                {needsPct + wantsPct + savingsPct}%
              </strong>
            </span>
            <span>
              {needsPct + wantsPct + savingsPct !== 100
                ? 'Adjust sliders so your total equals exactly 100%.'
                : savingsPct >= 15
                ? 'Balanced! You protected a healthy Future Goals habit.'
                : 'Total is 100%, but try keeping Savings at 15%–20%+ if possible.'}
            </span>
          </div>
        </div>
      )}

      {config.type === 'emergency_calc' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#364152] mb-1">
                Core Monthly Needs
              </label>
              <input
                type="number"
                min={5000}
                max={100000}
                step={1000}
                value={essentialMonthly}
                onChange={(e) => setEssentialMonthly(Math.max(1000, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-lg border border-[#D9E2E1] bg-white text-sm font-semibold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364152] mb-1">
                Coverage Months ({bufferMonths} mo)
              </label>
              <input
                type="range"
                min={3}
                max={6}
                step={1}
                value={bufferMonths}
                onChange={(e) => setBufferMonths(Number(e.target.value))}
                className="w-full mt-2.5 accent-[#078A84] cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#364152] mb-1">
                Monthly Contribution
              </label>
              <input
                type="number"
                min={1000}
                max={50000}
                step={500}
                value={monthlySaveRate}
                onChange={(e) => setMonthlySaveRate(Math.max(500, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-lg border border-[#D9E2E1] bg-white text-sm font-semibold tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-white border border-[#D9E2E1]">
              <p className="text-[11px] text-[#667085]">Starter 1-Mo Milestone</p>
              <p className="text-base font-bold text-[#111827] tabular-nums">
                {formatINR(essentialMonthly)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#D9E2E1]">
              <p className="text-[11px] text-[#667085]">Target {bufferMonths}-Mo Reserve</p>
              <p className="text-base font-bold text-[#056C69] tabular-nums">
                {formatINR(essentialMonthly * bufferMonths)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#D9E2E1] col-span-2 sm:col-span-1">
              <p className="text-[11px] text-[#667085]">Time to Full Buffer</p>
              <p className="text-base font-bold text-[#111827] tabular-nums">
                {Math.ceil((essentialMonthly * bufferMonths) / Math.max(monthlySaveRate, 1))} months
              </p>
            </div>
          </div>
        </div>
      )}

      {config.type === 'interest_compare' && (() => {
        const nominalFuture = Math.round(principal * Math.pow(1 + annualRate / 100, years));
        const inflationBasket = Math.round(principal * Math.pow(1 + inflationRate / 100, years));
        const simpleFuture = Math.round(principal * (1 + (annualRate / 100) * years));
        const beatInflation = nominalFuture >= inflationBasket;

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Annual Return</span>
                  <span className="tabular-nums">{annualRate}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={0.5}
                  value={annualRate}
                  onChange={(e) => setAnnualRate(Number(e.target.value))}
                  className="w-full accent-[#078A84] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Annual Inflation</span>
                  <span className="tabular-nums">{inflationRate}%</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={9}
                  step={0.5}
                  value={inflationRate}
                  onChange={(e) => setInflationRate(Number(e.target.value))}
                  className="w-full accent-[#111827] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Duration</span>
                  <span className="tabular-nums">{years} yrs</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  step={1}
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value))}
                  className="w-full accent-[#078A84] cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Simple Interest Value</p>
                <p className="text-base font-bold text-[#111827] tabular-nums">
                  {formatINR(simpleFuture)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Compounded Nominal Value</p>
                <p className="text-base font-bold text-[#056C69] tabular-nums">
                  {formatINR(nominalFuture)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Cost of ₹50k Goods Then</p>
                <p
                  className={`text-base font-bold tabular-nums ${
                    beatInflation ? 'text-[#047857]' : 'text-[#B91C1C]'
                  }`}
                >
                  {formatINR(inflationBasket)}
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {config.type === 'risk_return_matcher' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'short' as const, label: 'Short Horizon (0–12 Months)' },
              { id: 'medium' as const, label: 'Medium Horizon (1–3 Years)' },
              { id: 'long' as const, label: 'Long Horizon (5–10+ Years)' },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setSelectedHorizon(btn.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  selectedHorizon === btn.id
                    ? 'bg-[#078A84] text-white border-[#078A84]'
                    : 'bg-white text-[#364152] border-[#D9E2E1] hover:bg-[#F2F5F4]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-white border border-[#D9E2E1] text-xs space-y-1.5">
            {selectedHorizon === 'short' && (
              <>
                <p className="font-bold text-[#111827]">
                  Priority: 100% Capital Protection &amp; Liquidity
                </p>
                <p className="text-[#364152]">
                  Suitable Mix: Savings Account, Sweep FD, or Liquid/Overnight Debt Fund. Avoid
                  equities—a sudden 15% market drop cannot reliably recover before your deadline.
                </p>
              </>
            )}
            {selectedHorizon === 'medium' && (
              <>
                <p className="font-bold text-[#111827]">
                  Priority: Stability + Moderate Accrual Yield
                </p>
                <p className="text-[#364152]">
                  Suitable Mix: Fixed Deposits, Short-Duration Debt Funds, or a conservative Hybrid
                  allocation. Keep high-volatility small/mid-cap stocks out of 2-year goals.
                </p>
              </>
            )}
            {selectedHorizon === 'long' && (
              <>
                <p className="font-bold text-[#111827]">
                  Priority: Outpacing Inflation Through Diversified Compounding
                </p>
                <p className="text-[#364152]">
                  Suitable Mix: Broad Index Funds / Diversified Equity SIPs (65–80%) paired with a
                  stabilising Debt cushion (20–35%). Multi-year horizons absorb interim volatility.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {config.type === 'sip_mini' && (() => {
        const r = 12 / 12 / 100;
        const n = sipYears * 12;
        const invested = sipMonthly * n;
        const fv = Math.round(sipMonthly * (((Math.pow(1 + r, n) - 1) / r) * (1 + r)));
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Monthly SIP</span>
                  <span className="tabular-nums">{formatINR(sipMonthly)}</span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={15000}
                  step={500}
                  value={sipMonthly}
                  onChange={(e) => setSipMonthly(Number(e.target.value))}
                  className="w-full accent-[#078A84] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Duration</span>
                  <span className="tabular-nums">{sipYears} years</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  step={1}
                  value={sipYears}
                  onChange={(e) => setSipYears(Number(e.target.value))}
                  className="w-full accent-[#078A84] cursor-pointer"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Total Invested</p>
                <p className="text-sm font-bold text-[#111827] tabular-nums">
                  {formatINR(invested)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Est. Gain (@12%)</p>
                <p className="text-sm font-bold text-[#056C69] tabular-nums">
                  +{formatINR(fv - invested)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Illustrative Total</p>
                <p className="text-sm font-bold text-[#111827] tabular-nums">{formatINR(fv)}</p>
              </div>
            </div>
          </div>
        );
      })()}

      {config.type === 'expense_classifier' && (() => {
        const baseSurplus = 1200;
        const extra =
          (deliveryCut ? 1800 : 0) + (unusedSubsCut ? 650 : 0) + (upiCapSet ? 750 : 0);
        const monthlySurplus = baseSurplus + extra;
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                {
                  label: 'Halve impulse food deliveries (+₹1,800/mo)',
                  active: deliveryCut,
                  toggle: () => setDeliveryCut(!deliveryCut),
                },
                {
                  label: 'Cancel unused auto-renewals (+₹650/mo)',
                  active: unusedSubsCut,
                  toggle: () => setUnusedSubsCut(!unusedSubsCut),
                },
                {
                  label: 'Use dedicated capped UPI account (+₹750/mo)',
                  active: upiCapSet,
                  toggle: () => setUpiCapSet(!upiCapSet),
                },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={opt.toggle}
                  className={`p-3 rounded-xl border text-left text-xs font-semibold transition cursor-pointer ${
                    opt.active
                      ? 'bg-[#EEF8F7] border-[#078A84] text-[#056C69]'
                      : 'bg-white border-[#D9E2E1] text-[#364152]'
                  }`}
                >
                  {opt.active ? '✓ Applied: ' : '+ Try: '}
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#D9E2E1] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                Monthly Net Surplus:{' '}
                <strong className="text-[#056C69] tabular-nums">
                  {formatINR(monthlySurplus)}/mo
                </strong>
              </span>
              <span>
                12-Month Savings Capacity:{' '}
                <strong className="text-[#111827] tabular-nums">
                  {formatINR(monthlySurplus * 12)}/yr
                </strong>
              </span>
            </div>
          </div>
        );
      })()}

      <p className="text-xs text-[#667085]">{config.helperNote}</p>
    </div>
  );
};
