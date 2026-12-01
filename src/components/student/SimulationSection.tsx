import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarCheck2,
  History,
  Layers,
  Pause,
  Play,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useFinacate } from '../../context/FinacateContext';
import { MARKET_SCENARIOS } from '../../data/markets';
import type { VirtualTransaction } from '../../types/finacate';
import { AllocationBreakdownBar, AreaTrendChart } from '../ui/Charts';
import {
  Badge,
  Button,
  Card,
  DisclosureBanner,
  InlineAlert,
  formatINR,
  formatSignedPercent,
} from '../ui/DesignSystem';

interface SimulationSectionProps {
  initialSubTab?: string;
  onOpenMarketsSip: () => void;
  onOpenTopicLesson: (topicId: string) => void;
}

export const SimulationSection: React.FC<SimulationSectionProps> = ({
  initialSubTab,
  onOpenMarketsSip,
  onOpenTopicLesson,
}) => {
  const {
    state,
    activeStocks,
    activeFunds,
    portfolioSummary,
    setMarketScenario,
    executeAssetOrder,
    simulateNextSipInstallment,
    toggleSipStatus,
  } = useFinacate();

  const [subTab, setSubTab] = useState<'overview' | 'invest' | 'sip' | 'trading'>(
    initialSubTab && ['overview', 'invest', 'sip', 'trading'].includes(initialSubTab)
      ? (initialSubTab as 'overview' | 'invest' | 'sip' | 'trading')
      : 'overview'
  );

  const [latestFeedback, setLatestFeedback] = useState<{
    ok: boolean;
    message: string;
    tx?: VirtualTransaction;
  } | null>(null);

  // Virtual Investing quick ticket state
  const [invAssetType, setInvAssetType] = useState<'stock' | 'fund'>('stock');
  const [invSide, setInvSide] = useState<'BUY' | 'SELL'>('BUY');
  const [invSelectedStockId, setInvSelectedStockId] = useState('stk-hdfc');
  const [invSelectedFundId, setInvSelectedFundId] = useState('mf-nifty-idx');
  const [invQtyOrRupees, setInvQtyOrRupees] = useState(2);

  // Virtual Trading desk state
  const [tradeStockId, setTradeStockId] = useState('stk-reliance');
  const [tradeSide, setTradeSide] = useState<'BUY' | 'SELL'>('BUY');
  const [tradeQty, setTradeQty] = useState(2);

  const activeScenarioObj =
    MARKET_SCENARIOS.find((s) => s.id === state.marketScenario) ??
    MARKET_SCENARIOS[0];

  const handleInvestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (invAssetType === 'stock') {
      const res = executeAssetOrder({
        mode: 'invest',
        side: invSide,
        assetType: 'stock',
        assetId: invSelectedStockId,
        quantityOrUnits: Math.floor(invQtyOrRupees),
      });
      setLatestFeedback({ ok: res.ok, message: res.message, tx: res.transaction });
    } else {
      const fund = activeFunds.find((f) => f.id === invSelectedFundId);
      if (!fund) return;
      const units =
        invSide === 'BUY'
          ? Number((invQtyOrRupees / fund.currentNav).toFixed(3))
          : Number(invQtyOrRupees);
      const res = executeAssetOrder({
        mode: 'invest',
        side: invSide,
        assetType: 'fund',
        assetId: fund.id,
        quantityOrUnits: units,
      });
      setLatestFeedback({ ok: res.ok, message: res.message, tx: res.transaction });
    }
  };

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = executeAssetOrder({
      mode: 'trade',
      side: tradeSide,
      assetType: 'stock',
      assetId: tradeStockId,
      quantityOrUnits: Math.floor(tradeQty),
    });
    setLatestFeedback({ ok: res.ok, message: res.message, tx: res.transaction });
  };

  const tradingTopicUnlocked =
    state.topicProgress['t-trading']?.mastery === 'proficient' ||
    state.topicProgress['t-trading']?.mastery === 'mastered';

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Header & Practice Disclosure */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge tone="teal">Safe Virtual Practice</Badge>
            <span className="text-xs text-[#667085]">
              Initial Grant: {formatINR(state.initialVirtualGrant)} Virtual Capital
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            Financial Simulation Lab
          </h1>
          <p className="text-sm text-[#364152] mt-0.5">
            Practise asset allocation, SIP discipline, and order validation with virtual
            money—never real capital.
          </p>
        </div>

        <DisclosureBanner
          tone="amber"
          label="Virtual Practice Environment — Not a Brokerage"
        />
      </div>

      {/* Top Portfolio Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
        <Card padding="sm">
          <p className="text-xs font-medium text-[#667085]">Total Virtual Portfolio</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#111827] mt-1">
            {formatINR(portfolioSummary.totalPortfolioValue, 0)}
          </p>
          <p className="text-[11px] text-[#667085] mt-0.5">Cash + Current Holdings</p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#667085]">Available Virtual Cash</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#056C69] mt-1">
            {formatINR(state.virtualCash, 0)}
          </p>
          <p className="text-[11px] text-[#667085] mt-0.5">Ready for virtual orders</p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#667085]">Holdings Current Value</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#111827] mt-1">
            {formatINR(portfolioSummary.holdingsValue, 0)}
          </p>
          <p className="text-[11px] text-[#667085] mt-0.5">
            Invested cost: {formatINR(portfolioSummary.totalInvested, 0)}
          </p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#667085]">Unrealised P&amp;L</p>
          <p
            className={`text-xl sm:text-2xl font-extrabold mt-1 ${
              portfolioSummary.unrealisedPnL >= 0 ? 'text-[#047857]' : 'text-[#B91C1C]'
            }`}
          >
            {portfolioSummary.unrealisedPnL >= 0 ? '+' : ''}
            {formatINR(portfolioSummary.unrealisedPnL, 0)}
          </p>
          <p
            className={`text-[11px] font-semibold mt-0.5 ${
              portfolioSummary.unrealisedPnL >= 0 ? 'text-[#047857]' : 'text-[#B91C1C]'
            }`}
          >
            {formatSignedPercent(portfolioSummary.unrealisedPnLPercent)} vs cost basis
          </p>
        </Card>
      </div>

      {/* Market Scenario Simulator Strip */}
      <Card padding="sm" className="bg-[#F7FAF9] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#078A84]" />
            <span className="text-xs font-bold text-[#111827]">
              Test Market Condition Scenarios on Your Portfolio:
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {MARKET_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setMarketScenario(sc.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  state.marketScenario === sc.id
                    ? 'bg-[#078A84] text-white border-[#078A84]'
                    : 'bg-white text-[#364152] border-[#D9E2E1] hover:border-[#078A84]'
                }`}
              >
                {sc.shortLabel}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-[#364152]">{activeScenarioObj.educationalNote}</p>
      </Card>

      {/* Latest Simulation Learning Takeaway Banner */}
      {latestFeedback && (
        <div className="space-y-3">
          <InlineAlert
            tone={latestFeedback.ok ? 'success' : 'error'}
            title={latestFeedback.message}
            onDismiss={() => setLatestFeedback(null)}
          />
          {latestFeedback.tx && (
            <Card padding="sm" className="bg-[#EEF8F7] border-[#078A84]/40 space-y-1.5 text-xs">
              <p className="font-extrabold text-[#056C69] uppercase tracking-wider">
                Decision → Outcome → Concept Takeaway
              </p>
              <p className="text-[#111827]">
                <strong>Decision:</strong> {latestFeedback.tx.learningTakeaway.decision}{' '}
                • <strong>Outcome:</strong> {latestFeedback.tx.learningTakeaway.outcome}
              </p>
              <p className="text-[#364152] leading-relaxed">
                {latestFeedback.tx.learningTakeaway.explanation}
              </p>
              <p className="font-bold text-[#111827]">
                Key Takeaway: {latestFeedback.tx.learningTakeaway.takeaway}
              </p>
            </Card>
          )}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#D9E2E1] pb-3">
        {[
          { id: 'overview' as const, label: 'Portfolio & Holdings', icon: <Wallet className="w-3.5 h-3.5" /> },
          { id: 'invest' as const, label: 'Virtual Investing', icon: <Layers className="w-3.5 h-3.5" /> },
          { id: 'sip' as const, label: `Virtual SIPs (${state.sipPlans.length})`, icon: <CalendarCheck2 className="w-3.5 h-3.5" /> },
          { id: 'trading' as const, label: 'Virtual Trading Desk', icon: <ArrowUpDown className="w-3.5 h-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#111827] text-white'
                : 'bg-white text-[#364152] border border-[#D9E2E1] hover:bg-[#F7FAF9]'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ==================== 7.1 & 7.2 PORTFOLIO OVERVIEW ==================== */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Asset Allocation Breakdown */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  Virtual Capital Allocation Breakdown
                </h2>
                <p className="text-xs text-[#667085]">
                  Balance between uninvested virtual cash, equities/index funds, and stabilising debt/hybrid holdings.
                </p>
              </div>
            </div>
            <AllocationBreakdownBar
              segments={[
                { label: 'Virtual Cash Reserve', amount: state.virtualCash, color: '#CBD5E1' },
                { label: 'Equities & Index Funds', amount: portfolioSummary.equityValue, color: '#078A84' },
                {
                  label: 'Debt & Hybrid Funds',
                  amount: portfolioSummary.debtValue + portfolioSummary.hybridValue,
                  color: '#111827',
                },
              ]}
            />
          </Card>

          {/* Holdings Table */}
          <Card padding="none" className="overflow-hidden">
            <div className="p-5 border-b border-[#E6ECEB] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  Current Virtual Holdings ({state.holdings.length})
                </h2>
                <p className="text-xs text-[#667085]">
                  Avg purchase price vs. current illustrative value
                </p>
              </div>
              <Button size="sm" onClick={() => setSubTab('invest')}>
                + New Virtual Investment
              </Button>
            </div>

            {state.holdings.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-bold text-[#111827]">
                  No active virtual holdings yet
                </p>
                <p className="text-xs text-[#667085]">
                  Start by allocating virtual cash into an index fund, debt fund, or stock.
                </p>
                <Button size="sm" onClick={() => setSubTab('invest')}>
                  Open Virtual Investing
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F7FAF9] text-[#667085] border-b border-[#E6ECEB]">
                      <th className="py-3 px-4 font-semibold">Instrument</th>
                      <th className="py-3 px-4 font-semibold text-right">Qty / Units</th>
                      <th className="py-3 px-4 font-semibold text-right">Avg Buy</th>
                      <th className="py-3 px-4 font-semibold text-right">Current</th>
                      <th className="py-3 px-4 font-semibold text-right">Value</th>
                      <th className="py-3 px-4 font-semibold text-right">Unrealised P&amp;L</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6ECEB] tabular-nums">
                    {state.holdings.map((h) => {
                      const curUnit =
                        h.assetType === 'stock'
                          ? activeStocks.find((s) => s.id === h.assetId)?.currentPrice ??
                            h.avgBuyPrice
                          : activeFunds.find((f) => f.id === h.assetId)?.currentNav ??
                            h.avgBuyPrice;
                      const curVal = curUnit * h.quantity;
                      const pnl = curVal - h.totalInvested;
                      const pnlPct =
                        h.totalInvested > 0 ? (pnl / h.totalInvested) * 100 : 0;

                      return (
                        <tr key={h.assetId} className="hover:bg-[#F7FAF9]">
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-[#111827]">{h.name}</p>
                            <p className="text-[11px] text-[#667085]">
                              {h.assetType === 'stock' ? 'Equity Stock' : 'Mutual Fund'} ·{' '}
                              {h.categoryOrSector}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold">
                            {h.assetType === 'stock'
                              ? h.quantity.toFixed(0)
                              : h.quantity.toFixed(2)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {formatINR(h.avgBuyPrice, 2)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold">
                            {formatINR(curUnit, 2)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-[#111827]">
                            {formatINR(curVal, 0)}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-bold ${
                              pnl >= 0 ? 'text-[#047857]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {pnl >= 0 ? '+' : ''}
                            {formatINR(pnl, 0)} ({formatSignedPercent(pnlPct)})
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setInvAssetType(h.assetType);
                                setInvSide('SELL');
                                if (h.assetType === 'stock') {
                                  setInvSelectedStockId(h.assetId);
                                  setInvQtyOrRupees(1);
                                } else {
                                  setInvSelectedFundId(h.assetId);
                                  setInvQtyOrRupees(
                                    Number(Math.min(10, h.quantity).toFixed(2))
                                  );
                                }
                                setSubTab('invest');
                              }}
                              className="text-xs font-bold text-[#078A84] hover:underline cursor-pointer"
                            >
                              Sell / Adjust
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Recent Virtual Transactions & Learning Reflections */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#078A84]" />
                <h2 className="text-base font-bold text-[#111827]">
                  Virtual Transaction & Learning Log
                </h2>
              </div>
              <Badge tone="neutral">{state.transactions.length} entries</Badge>
            </div>

            <div className="space-y-3">
              {state.transactions.slice(0, 6).map((tx) => (
                <div
                  key={tx.id}
                  className="p-4 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB] space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          tx.type.includes('SELL')
                            ? 'warning'
                            : tx.type === 'SIP_CONTRIBUTION'
                            ? 'teal'
                            : 'success'
                        }
                      >
                        {tx.type.replace('_', ' ')}
                      </Badge>
                      <span className="text-sm font-bold text-[#111827]">
                        {tx.assetName}
                      </span>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="text-sm font-extrabold text-[#111827]">
                        {formatINR(tx.totalAmount, 0)}
                      </span>
                      <span className="text-xs text-[#667085] ml-2">
                        ({tx.timestamp})
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-[#364152]">
                    <strong className="text-[#056C69]">Learning reflection:</strong>{' '}
                    {tx.learningTakeaway.explanation}{' '}
                    <span className="font-semibold text-[#111827]">
                      {tx.learningTakeaway.takeaway}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ==================== 7.3 VIRTUAL INVESTING ==================== */}
      {subTab === 'invest' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">
                Long-Term Virtual Investment Ticket
              </h2>
              <p className="text-xs text-[#667085] mt-0.5">
                Allocate virtual cash into sample stocks or mutual funds, or redeem existing holdings.
              </p>
            </div>

            <form onSubmit={handleInvestSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInvSide('BUY');
                    setInvQtyOrRupees(invAssetType === 'stock' ? 2 : 3000);
                  }}
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    invSide === 'BUY'
                      ? 'bg-[#078A84] text-white border-[#078A84]'
                      : 'bg-white text-[#364152] border-[#D9E2E1]'
                  }`}
                >
                  Virtual BUY (Invest)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvSide('SELL');
                    setInvQtyOrRupees(invAssetType === 'stock' ? 1 : 10);
                  }}
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    invSide === 'SELL'
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-white text-[#364152] border-[#D9E2E1]'
                  }`}
                >
                  Virtual SELL (Redeem)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInvAssetType('stock');
                    setInvQtyOrRupees(2);
                  }}
                  className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    invAssetType === 'stock'
                      ? 'bg-[#EEF8F7] text-[#056C69] border-[#078A84]'
                      : 'bg-[#F7FAF9] text-[#667085] border-[#D9E2E1]'
                  }`}
                >
                  Direct Equity Stock
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvAssetType('fund');
                    setInvQtyOrRupees(invSide === 'BUY' ? 3000 : 10);
                  }}
                  className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    invAssetType === 'fund'
                      ? 'bg-[#EEF8F7] text-[#056C69] border-[#078A84]'
                      : 'bg-[#F7FAF9] text-[#667085] border-[#D9E2E1]'
                  }`}
                >
                  Diversified Mutual Fund
                </button>
              </div>

              {invAssetType === 'stock' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#364152] mb-1.5">
                    Select Indian Equity
                  </label>
                  <select
                    value={invSelectedStockId}
                    onChange={(e) => setInvSelectedStockId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E2E1] bg-[#F7FAF9] text-sm font-semibold"
                  >
                    {activeStocks.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.symbol}) — {formatINR(s.currentPrice, 2)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#364152] mb-1.5">
                    Select Sample Mutual Fund
                  </label>
                  <select
                    value={invSelectedFundId}
                    onChange={(e) => setInvSelectedFundId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E2E1] bg-[#F7FAF9] text-sm font-semibold"
                  >
                    {activeFunds.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.shortName} ({f.category}) — NAV {formatINR(f.currentNav, 2)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#364152] mb-1.5">
                  {invAssetType === 'stock'
                    ? 'Number of Whole Shares'
                    : invSide === 'BUY'
                    ? 'Lump-Sum Virtual Amount (₹)'
                    : 'Units to Redeem'}
                </label>
                <input
                  type="number"
                  min={1}
                  step={invAssetType === 'stock' ? 1 : invSide === 'BUY' ? 500 : 1}
                  value={invQtyOrRupees}
                  onChange={(e) => setInvQtyOrRupees(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E2E1] text-sm font-bold tabular-nums"
                  required
                />
              </div>

              {(() => {
                const stk = activeStocks.find((s) => s.id === invSelectedStockId);
                const fund = activeFunds.find((f) => f.id === invSelectedFundId);
                const estValue =
                  invAssetType === 'stock'
                    ? Math.floor(invQtyOrRupees) * (stk?.currentPrice ?? 0)
                    : invSide === 'BUY'
                    ? invQtyOrRupees
                    : invQtyOrRupees * (fund?.currentNav ?? 0);
                const held = state.holdings.find(
                  (h) =>
                    h.assetId ===
                    (invAssetType === 'stock' ? invSelectedStockId : invSelectedFundId)
                );

                return (
                  <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-1.5 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#667085]">Estimated Order Value:</span>
                      <span className="font-extrabold text-[#111827]">
                        {formatINR(estValue, 2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#667085]">Available Virtual Cash:</span>
                      <span className="font-bold text-[#056C69]">
                        {formatINR(state.virtualCash, 2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#667085]">Currently Held in Portfolio:</span>
                      <span className="font-bold text-[#111827]">
                        {held
                          ? `${held.quantity.toFixed(
                              invAssetType === 'stock' ? 0 : 2
                            )} ${invAssetType === 'stock' ? 'shares' : 'units'}`
                          : 'None'}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <Button type="submit" variant="primary" size="lg" className="w-full">
                Confirm Virtual {invSide}
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-5 space-y-4 bg-[#F7FAF9]">
            <h3 className="text-base font-bold text-[#111827]">
              Before You Allocate Virtual Capital
            </h3>
            <div className="space-y-3 text-xs text-[#364152] leading-relaxed">
              <div className="p-3.5 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="font-bold text-[#111827]">1. Check Single-Stock Weight</p>
                <p className="mt-1">
                  Putting more than 25–30% of your capital into one stock creates
                  company-specific concentration risk.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="font-bold text-[#111827]">2. Pair Growth with Stability</p>
                <p className="mt-1">
                  Try holding a Debt or Hybrid mutual fund alongside equities, then test
                  the <strong>Market Dip (-4.5%)</strong> scenario button above to see
                  how it cushions volatility.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#D9E2E1]">
                <p className="font-bold text-[#111827]">
                  3. Unrealised vs. Realised Gains
                </p>
                <p className="mt-1">
                  Paper fluctuations only lock in when you sell—avoid panic-selling
                  quality long-term holdings during normal dips.
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ==================== 7.4 VIRTUAL SIP MANAGEMENT ==================== */}
      {subTab === 'sip' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">
                Active Virtual SIP Plans
              </h2>
              <p className="text-xs text-[#667085]">
                Simulate recurring monthly contributions and watch rupee-cost averaging update your portfolio.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={onOpenMarketsSip}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Create New Virtual SIP
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.sipPlans.map((plan) => {
              const fund = activeFunds.find((f) => f.id === plan.fundId);
              const curNav = fund?.currentNav ?? 100;
              const curVal = plan.accumulatedUnits * curNav;
              const gain = curVal - plan.totalContributed;

              return (
                <Card key={plan.id} className="flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge tone="teal">{plan.category}</Badge>
                      <Badge
                        tone={plan.status === 'Active' ? 'success' : 'warning'}
                      >
                        {plan.status}
                      </Badge>
                    </div>
                    <h3 className="text-base font-extrabold text-[#111827]">
                      {plan.fundName}
                    </h3>
                    <p className="text-xs text-[#667085]">
                      Duration: {plan.durationYears} yrs · Installments simulated:{' '}
                      <strong>{plan.installmentsCompleted}</strong>
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB] text-xs tabular-nums">
                    <div>
                      <p className="text-[#667085]">Monthly SIP</p>
                      <p className="font-extrabold text-[#111827] mt-0.5">
                        {formatINR(plan.monthlyAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#667085]">Contributed</p>
                      <p className="font-bold text-[#111827] mt-0.5">
                        {formatINR(plan.totalContributed)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#667085]">Illustr. Value</p>
                      <p className="font-extrabold text-[#056C69] mt-0.5">
                        {formatINR(curVal, 0)}{' '}
                        <span className="text-[10px]">
                          ({gain >= 0 ? '+' : ''}
                          {formatINR(gain, 0)})
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6ECEB]">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={plan.status !== 'Active'}
                      onClick={() => {
                        const res = simulateNextSipInstallment(plan.id);
                        setLatestFeedback({
                          ok: res.ok,
                          message: res.message,
                          tx: res.transaction,
                        });
                      }}
                      leftIcon={<Play className="w-3.5 h-3.5" />}
                    >
                      Simulate Next Contribution ({formatINR(plan.monthlyAmount)})
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleSipStatus(plan.id)}
                      leftIcon={<Pause className="w-3.5 h-3.5" />}
                    >
                      {plan.status === 'Active' ? 'Pause' : 'Resume'}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== 7.5 VIRTUAL TRADING DESK ==================== */}
      {subTab === 'trading' && (() => {
        const selectedStk =
          activeStocks.find((s) => s.id === tradeStockId) ?? activeStocks[0];
        const held = state.holdings.find((h) => h.assetId === selectedStk.id);
        const orderTotal = Math.floor(tradeQty) * selectedStk.currentPrice;
        const capSharePct =
          portfolioSummary.totalPortfolioValue > 0
            ? Math.round((orderTotal / portfolioSummary.totalPortfolioValue) * 100)
            : 0;

        return (
          <div className="space-y-5">
            {!tradingTopicUnlocked && (
              <div className="p-4 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] flex flex-wrap items-center justify-between gap-3 text-xs text-[#92400E]">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">
                      Foundations Reminder: Trading Fundamentals not yet completed
                    </p>
                    <p className="mt-0.5">
                      You can explore virtual market-order mechanics safely here, but
                      Finacate recommends completing Risk &amp; Diversification and
                      Trading Fundamentals first.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenTopicLesson('t-inv-basics')}
                >
                  View Investing &amp; Risk Path
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Chart & Instrument Inspector */}
              <Card className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <select
                    value={tradeStockId}
                    onChange={(e) => setTradeStockId(e.target.value)}
                    className="px-3.5 py-2 rounded-xl border border-[#D9E2E1] bg-[#F7FAF9] text-sm font-extrabold text-[#111827]"
                  >
                    {activeStocks.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.symbol} — {s.name}
                      </option>
                    ))}
                  </select>

                  <div className="text-right tabular-nums">
                    <p className="text-xl font-extrabold text-[#111827]">
                      {formatINR(selectedStk.currentPrice, 2)}
                    </p>
                    <p
                      className={`text-xs font-bold ${
                        selectedStk.effectiveChangePct >= 0
                          ? 'text-[#047857]'
                          : 'text-[#B91C1C]'
                      }`}
                    >
                      {formatSignedPercent(selectedStk.effectiveChangePct)} (Illustrative)
                    </p>
                  </div>
                </div>

                <AreaTrendChart
                  data={selectedStk.priceHistory}
                  positive={selectedStk.effectiveChangePct >= 0}
                  subtitle={`${selectedStk.symbol} simulated price feed — not real-time`}
                />

                <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]">
                    <p className="text-[#667085]">Held Quantity</p>
                    <p className="text-sm font-extrabold text-[#111827] mt-0.5">
                      {held ? `${held.quantity} shares` : '0 shares'}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]">
                    <p className="text-[#667085]">Avg Entry Price</p>
                    <p className="text-sm font-bold text-[#111827] mt-0.5">
                      {held ? formatINR(held.avgBuyPrice, 2) : '—'}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]">
                    <p className="text-[#667085]">Risk Profile</p>
                    <p className="text-sm font-bold text-[#111827] mt-0.5">
                      {selectedStk.riskLevel}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Simplified Market-Order Ticket */}
              <Card className="lg:col-span-5 space-y-4">
                <div>
                  <Badge tone="charcoal">Market-Order Simulation</Badge>
                  <h3 className="text-lg font-extrabold text-[#111827] mt-1.5">
                    Virtual Trade Ticket
                  </h3>
                </div>

                <form onSubmit={handleTradeSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTradeSide('BUY')}
                      className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        tradeSide === 'BUY'
                          ? 'bg-[#078A84] text-white border-[#078A84]'
                          : 'bg-white text-[#364152] border-[#D9E2E1]'
                      }`}
                    >
                      BUY {selectedStk.symbol}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTradeSide('SELL')}
                      className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        tradeSide === 'SELL'
                          ? 'bg-[#DC2626] text-white border-[#DC2626]'
                          : 'bg-white text-[#364152] border-[#D9E2E1]'
                      }`}
                    >
                      SELL {selectedStk.symbol}
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#364152] mb-1.5">
                      Share Quantity
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={tradeQty}
                      onChange={(e) => setTradeQty(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E2E1] text-sm font-bold tabular-nums"
                      required
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-1.5 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#667085]">Order Review Value:</span>
                      <span className="font-extrabold text-[#111827]">
                        {formatINR(orderTotal, 2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#667085]">Available Virtual Cash:</span>
                      <span className="font-bold text-[#056C69]">
                        {formatINR(state.virtualCash, 2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#667085]">Order Size vs Portfolio:</span>
                      <span
                        className={`font-bold ${
                          capSharePct > 25 ? 'text-[#B45309]' : 'text-[#111827]'
                        }`}
                      >
                        {capSharePct}% of capital
                      </span>
                    </div>
                  </div>

                  {capSharePct > 25 && tradeSide === 'BUY' && (
                    <p className="text-[11px] text-[#B45309] bg-[#FFFBEB] p-2.5 rounded-lg border border-[#FDE68A]">
                      Position-sizing note: Committing {capSharePct}% of your portfolio
                      in a single trade increases drawdown exposure. Finacate evaluates
                      risk discipline, not reckless virtual bets.
                    </p>
                  )}

                  <Button type="submit" variant="primary" size="lg" className="w-full">
                    Submit Virtual {tradeSide} Order
                  </Button>
                </form>
              </Card>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
