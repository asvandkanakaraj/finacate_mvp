import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CalendarCheck2,
  CheckCircle2,
  Info,
  Layers,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useFinacate } from '../../context/FinacateContext';
import type { MutualFundCategory, VirtualTransaction } from '../../types/finacate';
import { AreaTrendChart, SipProjectionChart, Sparkline } from '../ui/Charts';
import {
  Badge,
  Button,
  Card,
  DisclosureBanner,
  InlineAlert,
  Modal,
  formatINR,
  formatSignedPercent,
} from '../ui/DesignSystem';

interface MarketsSectionProps {
  initialSubTab?: string;
  onJumpToSimulation: (sub?: string) => void;
}

export const MarketsSection: React.FC<MarketsSectionProps> = ({
  initialSubTab,
  onJumpToSimulation,
}) => {
  const {
    state,
    activeIndices,
    activeStocks,
    activeFunds,
    toggleWatchlist,
    executeAssetOrder,
    createVirtualSip,
  } = useFinacate();

  const [subTab, setSubTab] = useState<'overview' | 'stocks' | 'funds' | 'sip'>(
    initialSubTab && ['overview', 'stocks', 'funds', 'sip'].includes(initialSubTab)
      ? (initialSubTab as 'overview' | 'stocks' | 'funds' | 'sip')
      : 'overview'
  );

  // Detail selections
  const [selectedStockId, setSelectedStockId] = useState<string | null>(null);
  const [selectedFundId, setSelectedFundId] = useState<string | null>(null);

  // Overview index chart selector
  const [selectedIndexId, setSelectedIndexId] = useState('idx-nifty');
  const [indexRange, setIndexRange] = useState<'1M' | '6M' | '1Y'>('6M');

  // Filters
  const [stockSearch, setStockSearch] = useState('');
  const [fundCategoryFilter, setFundCategoryFilter] = useState<'All' | MutualFundCategory>('All');

  // Order Modal state (Stocks & Funds)
  const [orderModal, setOrderModal] = useState<{
    open: boolean;
    side: 'BUY' | 'SELL';
    assetType: 'stock' | 'fund';
    assetId: string;
  } | null>(null);
  const [orderInputAmountOrQty, setOrderInputAmountOrQty] = useState<number>(1);
  const [orderFeedback, setOrderFeedback] = useState<{
    ok: boolean;
    message: string;
    tx?: VirtualTransaction;
  } | null>(null);

  // SIP Calculator & Creator state
  const [sipMonthly, setSipMonthly] = useState(3000);
  const [sipDurationYrs, setSipDurationYrs] = useState(10);
  const [sipExpectedRate, setSipExpectedRate] = useState(12);
  const [sipSelectedFundId, setSipSelectedFundId] = useState('mf-nifty-idx');
  const [sipReviewModalOpen, setSipReviewModalOpen] = useState(false);
  const [sipCreationBanner, setSipCreationBanner] = useState<{
    ok: boolean;
    message: string;
    tx?: VirtualTransaction;
  } | null>(null);

  // SIP Future Value math (standard monthly compounding)
  const sipProjection = useMemo(() => {
    const monthlyRate = sipExpectedRate / 12 / 100;
    const totalMonths = sipDurationYrs * 12;
    const totalInvested = sipMonthly * totalMonths;
    const futureValue =
      monthlyRate === 0
        ? totalInvested
        : Math.round(
            sipMonthly *
              (((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate) *
                (1 + monthlyRate))
          );
    const estReturns = Math.max(0, futureValue - totalInvested);

    const yearlyData: { year: number; invested: number; totalValue: number }[] = [];
    for (let y = 1; y <= sipDurationYrs; y++) {
      const m = y * 12;
      const inv = sipMonthly * m;
      const val =
        monthlyRate === 0
          ? inv
          : Math.round(
              sipMonthly *
                (((Math.pow(1 + monthlyRate, m) - 1) / monthlyRate) *
                  (1 + monthlyRate))
            );
      yearlyData.push({ year: y, invested: inv, totalValue: val });
    }

    return { totalInvested, futureValue, estReturns, yearlyData };
  }, [sipMonthly, sipDurationYrs, sipExpectedRate]);

  const selectedStock = activeStocks.find((s) => s.id === selectedStockId) ?? null;
  const selectedFund = activeFunds.find((f) => f.id === selectedFundId) ?? null;

  const openBuySellModal = (
    side: 'BUY' | 'SELL',
    assetType: 'stock' | 'fund',
    assetId: string
  ) => {
    setOrderFeedback(null);
    setOrderInputAmountOrQty(assetType === 'stock' ? 2 : 2000);
    setOrderModal({ open: true, side, assetType, assetId });
  };

  const handleConfirmOrder = () => {
    if (!orderModal) return;
    if (orderModal.assetType === 'stock') {
      const res = executeAssetOrder({
        mode: 'invest',
        side: orderModal.side,
        assetType: 'stock',
        assetId: orderModal.assetId,
        quantityOrUnits: Math.floor(orderInputAmountOrQty),
      });
      setOrderFeedback({ ok: res.ok, message: res.message, tx: res.transaction });
    } else {
      const fund = activeFunds.find((f) => f.id === orderModal.assetId);
      if (!fund) return;
      // For BUY on fund, user enters ₹ amount; for SELL on fund, user enters units to redeem
      const units =
        orderModal.side === 'BUY'
          ? Number((orderInputAmountOrQty / fund.currentNav).toFixed(3))
          : Number(orderInputAmountOrQty);
      const res = executeAssetOrder({
        mode: 'invest',
        side: orderModal.side,
        assetType: 'fund',
        assetId: fund.id,
        quantityOrUnits: units,
      });
      setOrderFeedback({ ok: res.ok, message: res.message, tx: res.transaction });
    }
  };

  const handleConfirmSipPlan = () => {
    const res = createVirtualSip({
      fundId: sipSelectedFundId,
      monthlyAmount: sipMonthly,
      durationYears: sipDurationYrs,
      expectedAnnualReturn: sipExpectedRate,
    });
    setSipCreationBanner({
      ok: res.ok,
      message: res.message,
      tx: res.transaction,
    });
    setSipReviewModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Header & Mandatory Illustrative Disclosure */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            Markets & Financial Instruments
          </h1>
          <p className="text-sm text-[#364152] mt-0.5">
            Understand benchmarks, company fundamentals, mutual funds, and SIP compounding in INR.
          </p>
        </div>
        <DisclosureBanner
          tone="teal"
          label="Illustrative data for demonstration only."
          detail="Virtual capital only — not live market prices"
        />
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#D9E2E1] pb-3">
        {[
          { id: 'overview' as const, label: 'Market Overview' },
          { id: 'stocks' as const, label: 'Stocks (Equities)' },
          { id: 'funds' as const, label: 'Mutual Funds' },
          { id: 'sip' as const, label: 'SIP Calculator & Planner' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setSubTab(t.id);
              setSelectedStockId(null);
              setSelectedFundId(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              subTab === t.id
                ? 'bg-[#111827] text-white'
                : 'bg-white text-[#364152] border border-[#D9E2E1] hover:bg-[#F7FAF9]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== 6.1 MARKET OVERVIEW ==================== */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Index Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeIndices.map((idx) => {
              const up = idx.changePercent >= 0;
              const selected = idx.id === selectedIndexId;
              return (
                <Card
                  key={idx.id}
                  padding="sm"
                  hoverable
                  onClick={() => setSelectedIndexId(idx.id)}
                  className={selected ? 'ring-2 ring-[#078A84] border-[#078A84]' : ''}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#667085]">
                      {idx.exchange}
                    </span>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        up ? 'text-[#047857]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {formatSignedPercent(idx.changePercent)}
                    </span>
                  </div>
                  <p className="text-base font-extrabold text-[#111827] mt-1">
                    {idx.name}
                  </p>
                  <div className="flex items-end justify-between mt-3">
                    <p className="text-lg font-extrabold text-[#111827] tabular-nums">
                      {idx.value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                    <Sparkline data={idx.history1M} positive={up} width={78} height={28} />
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Interactive Benchmark Chart */}
          {(() => {
            const activeIdxObj =
              activeIndices.find((i) => i.id === selectedIndexId) ?? activeIndices[0];
            const chartSeries =
              indexRange === '1M'
                ? activeIdxObj.history1M
                : indexRange === '6M'
                ? activeIdxObj.history6M
                : activeIdxObj.history1Y;

            return (
              <Card className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-extrabold text-[#111827]">
                        {activeIdxObj.name} — Benchmark Trajectory
                      </h2>
                      <Badge tone="neutral">Demo Index</Badge>
                    </div>
                    <p className="text-xs text-[#667085] mt-0.5">
                      {activeIdxObj.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 bg-[#F7FAF9] p-1 rounded-xl border border-[#D9E2E1]">
                    {(['1M', '6M', '1Y'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setIndexRange(r)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          indexRange === r
                            ? 'bg-white text-[#111827] shadow-2xs'
                            : 'text-[#667085]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <AreaTrendChart
                  data={chartSeries}
                  positive={activeIdxObj.changePercent >= 0}
                  valuePrefix=""
                  subtitle={`${activeIdxObj.name} (${indexRange} illustrative index points)`}
                />
              </Card>
            );
          })()}

          {/* Selected Stocks + Selected Mutual Funds Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#111827]">
                    Watchlist & Large-Cap Equities
                  </h3>
                  <p className="text-xs text-[#667085]">
                    Select a company to inspect fundamentals and practise virtual investing.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSubTab('stocks')}
                >
                  View all stocks
                </Button>
              </div>

              <div className="divide-y divide-[#E6ECEB]">
                {activeStocks.slice(0, 4).map((stk) => {
                  const up = stk.effectiveChangePct >= 0;
                  return (
                    <div
                      key={stk.id}
                      onClick={() => {
                        setSubTab('stocks');
                        setSelectedStockId(stk.id);
                      }}
                      className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#F7FAF9] px-2 rounded-lg transition"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#111827]">
                          {stk.name}{' '}
                          <span className="text-xs font-semibold text-[#667085]">
                            ({stk.symbol})
                          </span>
                        </p>
                        <p className="text-xs text-[#667085]">{stk.sector}</p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="text-sm font-bold text-[#111827]">
                          {formatINR(stk.currentPrice, 2)}
                        </p>
                        <p
                          className={`text-xs font-semibold ${
                            up ? 'text-[#047857]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {formatSignedPercent(stk.effectiveChangePct)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#111827]">
                    Curated Sample Mutual Funds
                  </h3>
                  <p className="text-xs text-[#667085]">
                    Compare Index, Active Equity, Debt, and Hybrid fund structures.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSubTab('funds')}
                >
                  Explore funds
                </Button>
              </div>

              <div className="divide-y divide-[#E6ECEB]">
                {activeFunds.slice(0, 4).map((f) => (
                  <div
                    key={f.id}
                    onClick={() => {
                      setSubTab('funds');
                      setSelectedFundId(f.id);
                    }}
                    className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#F7FAF9] px-2 rounded-lg transition"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#111827]">{f.shortName}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge tone="teal">{f.category}</Badge>
                        <span className="text-[11px] text-[#667085]">
                          Risk: {f.riskLevel}
                        </span>
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="text-sm font-bold text-[#111827]">
                        NAV {formatINR(f.currentNav, 2)}
                      </p>
                      <p className="text-xs text-[#056C69] font-semibold">
                        3Y Illustr.: {f.cagr3Y}% p.a.
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ==================== 6.2 STOCKS SECTION & DETAIL ==================== */}
      {subTab === 'stocks' && !selectedStock && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-3" />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search stock name, symbol, or sector..."
                className="w-full pl-9 pr-4 py-2 text-sm rounded-xl bg-white border border-[#D9E2E1] focus:outline-none focus:border-[#078A84]"
              />
            </div>
            <p className="text-xs text-[#667085]">
              Available Virtual Cash:{' '}
              <strong className="text-[#111827] tabular-nums">
                {formatINR(state.virtualCash, 2)}
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeStocks
              .filter(
                (s) =>
                  s.name.toLowerCase().includes(stockSearch.toLowerCase()) ||
                  s.symbol.toLowerCase().includes(stockSearch.toLowerCase()) ||
                  s.sector.toLowerCase().includes(stockSearch.toLowerCase())
              )
              .map((stk) => {
                const up = stk.effectiveChangePct >= 0;
                const watched = state.watchlistStockIds.includes(stk.id);
                const held = state.holdings.find((h) => h.assetId === stk.id);

                return (
                  <Card
                    key={stk.id}
                    hoverable
                    onClick={() => setSelectedStockId(stk.id)}
                    className="flex flex-col justify-between space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-[#056C69] bg-[#EEF8F7] px-2 py-0.5 rounded-md">
                            {stk.symbol}
                          </span>
                          <span className="text-xs text-[#667085]">
                            {stk.marketCapCategory}
                          </span>
                          {held && (
                            <Badge tone="teal">{held.quantity} held</Badge>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-[#111827] mt-1.5">
                          {stk.name}
                        </h3>
                        <p className="text-xs text-[#667085]">{stk.sector}</p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWatchlist(stk.id);
                        }}
                        className={`p-2 rounded-lg border transition cursor-pointer ${
                          watched
                            ? 'bg-[#EEF8F7] border-[#078A84] text-[#078A84]'
                            : 'bg-white border-[#D9E2E1] text-[#667085]'
                        }`}
                        title={watched ? 'In Watchlist' : 'Add to Watchlist'}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-end justify-between pt-2 border-t border-[#E6ECEB]">
                      <div className="tabular-nums">
                        <p className="text-xl font-extrabold text-[#111827]">
                          {formatINR(stk.currentPrice, 2)}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            up ? 'text-[#047857]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {up ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5" />
                          )}
                          {formatSignedPercent(stk.effectiveChangePct)} (Illustrative)
                        </span>
                      </div>

                      <Sparkline
                        data={stk.priceHistory}
                        positive={up}
                        width={100}
                        height={34}
                      />
                    </div>
                  </Card>
                );
              })}
          </div>
        </div>
      )}

      {/* Stock Detail Page */}
      {subTab === 'stocks' && selectedStock && (() => {
        const up = selectedStock.effectiveChangePct >= 0;
        const held = state.holdings.find((h) => h.assetId === selectedStock.id);

        return (
          <div className="space-y-6 animate-page-enter">
            <button
              type="button"
              onClick={() => setSelectedStockId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#364152] hover:text-[#111827] px-3 py-1.5 rounded-lg bg-white border border-[#D9E2E1] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to All Stocks
            </button>

            <Card padding="lg" className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6ECEB] pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="teal">{selectedStock.symbol}</Badge>
                    <Badge tone="neutral">{selectedStock.sector}</Badge>
                    <Badge tone="warning">Risk: {selectedStock.riskLevel}</Badge>
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#111827] mt-2">
                    {selectedStock.name}
                  </h2>
                  <p className="text-xs text-[#667085] mt-0.5">
                    Illustrative quote for educational simulation — not live exchange data
                  </p>
                </div>

                <div className="text-left sm:text-right tabular-nums">
                  <p className="text-3xl font-extrabold text-[#111827]">
                    {formatINR(selectedStock.currentPrice, 2)}
                  </p>
                  <p
                    className={`text-sm font-bold ${
                      up ? 'text-[#047857]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {formatSignedPercent(selectedStock.effectiveChangePct)} today (Demo)
                  </p>
                </div>
              </div>

              {/* Price Chart */}
              <AreaTrendChart
                data={selectedStock.priceHistory}
                positive={up}
                subtitle={`${selectedStock.symbol} illustrative price history (INR)`}
              />

              {/* Virtual Buy & Sell Actions Bar */}
              <div className="p-4 rounded-2xl bg-[#F7FAF9] border border-[#D9E2E1] flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-[#111827]">
                    Practise in Virtual Portfolio (Available Cash:{' '}
                    <span className="text-[#056C69] tabular-nums">
                      {formatINR(state.virtualCash, 2)}
                    </span>
                    )
                  </p>
                  <p className="text-[#667085]">
                    {held
                      ? `You currently hold ${held.quantity} virtual shares (Avg Buy: ${formatINR(
                          held.avgBuyPrice,
                          2
                        )}).`
                      : 'You do not currently hold virtual shares of this company.'}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <Button
                    variant="primary"
                    onClick={() => openBuySellModal('BUY', 'stock', selectedStock.id)}
                  >
                    Virtual Buy
                  </Button>
                  <Button
                    variant="outline"
                    disabled={!held}
                    onClick={() => openBuySellModal('SELL', 'stock', selectedStock.id)}
                  >
                    Virtual Sell
                  </Button>
                </div>
              </div>

              {/* Company Overview & Key Highlights */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="text-base font-bold text-[#111827]">
                    About the Business
                  </h3>
                  <p className="text-sm text-[#364152] leading-relaxed">
                    {selectedStock.about}
                  </p>

                  <h3 className="text-base font-bold text-[#111827] pt-2">
                    Key Financial Concepts Relevant to {selectedStock.symbol}
                  </h3>
                  <div className="space-y-3">
                    {selectedStock.keyConcepts.map((kc) => (
                      <div
                        key={kc.title}
                        className="p-4 rounded-xl bg-[#EEF8F7] border border-[#B6E6E0] text-xs space-y-1"
                      >
                        <p className="font-bold text-[#056C69]">{kc.title}</p>
                        <p className="text-[#364152] leading-relaxed">
                          {kc.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <h3 className="text-base font-bold text-[#111827]">
                    Illustrative Fundamentals
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedStock.financialHighlights.map((fh) => (
                      <div
                        key={fh.label}
                        className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]"
                      >
                        <p className="text-[11px] text-[#667085]">{fh.label}</p>
                        <p className="text-sm font-bold text-[#111827] mt-1 tabular-nums">
                          {fh.value}
                        </p>
                      </div>
                    ))}
                    <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]">
                      <p className="text-[11px] text-[#667085]">52W Illustrative High</p>
                      <p className="text-sm font-bold text-[#111827] mt-1 tabular-nums">
                        {formatINR(selectedStock.high52W)}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]">
                      <p className="text-[11px] text-[#667085]">52W Illustrative Low</p>
                      <p className="text-sm font-bold text-[#111827] mt-1 tabular-nums">
                        {formatINR(selectedStock.low52W)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        );
      })()}

      {/* ==================== 6.3 MUTUAL FUNDS SECTION & DETAIL ==================== */}
      {subTab === 'funds' && !selectedFund && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Index Fund', 'Equity', 'Debt', 'Hybrid'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFundCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    fundCategoryFilter === cat
                      ? 'bg-[#078A84] text-white border-[#078A84]'
                      : 'bg-white text-[#364152] border-[#D9E2E1] hover:bg-[#F7FAF9]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#667085]">
              Sample educational funds — figures are not real AMC returns
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeFunds
              .filter(
                (f) => fundCategoryFilter === 'All' || f.category === fundCategoryFilter
              )
              .map((fund) => (
                <Card
                  key={fund.id}
                  hoverable
                  onClick={() => setSelectedFundId(fund.id)}
                  className="flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="teal">{fund.category}</Badge>
                      <Badge
                        tone={
                          fund.riskLevel.includes('Low')
                            ? 'success'
                            : fund.riskLevel === 'Moderate'
                            ? 'neutral'
                            : 'warning'
                        }
                      >
                        Risk: {fund.riskLevel}
                      </Badge>
                    </div>
                    <h3 className="text-base font-bold text-[#111827]">{fund.name}</h3>
                    <p className="text-xs text-[#667085] line-clamp-2">
                      {fund.objective}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E6ECEB] grid grid-cols-3 gap-2 tabular-nums">
                    <div>
                      <p className="text-[11px] text-[#667085]">Illustrative NAV</p>
                      <p className="text-sm font-extrabold text-[#111827]">
                        {formatINR(fund.currentNav, 2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#667085]">3Y Illustr. CAGR</p>
                      <p className="text-sm font-extrabold text-[#056C69]">
                        {fund.cagr3Y}% p.a.
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#667085]">Expense Ratio</p>
                      <p className="text-sm font-bold text-[#364152]">
                        {fund.expenseRatio}%
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
          </div>
        </div>
      )}

      {/* Mutual Fund Detail Page */}
      {subTab === 'funds' && selectedFund && (() => {
        const held = state.holdings.find((h) => h.assetId === selectedFund.id);
        return (
          <div className="space-y-6 animate-page-enter">
            <button
              type="button"
              onClick={() => setSelectedFundId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#364152] hover:text-[#111827] px-3 py-1.5 rounded-lg bg-white border border-[#D9E2E1] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Mutual Funds
            </button>

            <Card padding="lg" className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6ECEB] pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="teal">{selectedFund.category}</Badge>
                    <Badge tone="warning">Riskometer: {selectedFund.riskLevel}</Badge>
                    <Badge tone="neutral">Expense Ratio: {selectedFund.expenseRatio}%</Badge>
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#111827] mt-2">
                    {selectedFund.name}
                  </h2>
                  <p className="text-xs text-[#667085] mt-0.5">
                    Sample educational mutual fund — illustrative NAV & performance
                  </p>
                </div>

                <div className="text-left sm:text-right tabular-nums">
                  <p className="text-3xl font-extrabold text-[#111827]">
                    {formatINR(selectedFund.currentNav, 2)}
                  </p>
                  <p className="text-xs font-semibold text-[#056C69]">
                    Illustrative NAV per unit
                  </p>
                </div>
              </div>

              <AreaTrendChart
                data={selectedFund.navHistory}
                positive={true}
                subtitle={`${selectedFund.shortName} illustrative NAV progression`}
              />

              {/* One-Time & Virtual SIP Actions */}
              <div className="p-4 rounded-2xl bg-[#EEF8F7] border border-[#B6E6E0] flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-[#111827]">
                    Practise Lump-Sum or Recurring Virtual SIP
                  </p>
                  <p className="text-[#364152]">
                    {held
                      ? `Currently holding ${held.quantity.toFixed(2)} units (Current Value: ${formatINR(
                          held.quantity * selectedFund.currentNav
                        )}).`
                      : `Min Virtual SIP: ${formatINR(selectedFund.minSipAmount)}/mo · Min One-Time: ${formatINR(
                          selectedFund.minLumpSum
                        )}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="primary"
                    onClick={() => {
                      setSipSelectedFundId(selectedFund.id);
                      setSelectedFundId(null);
                      setSubTab('sip');
                    }}
                    leftIcon={<CalendarCheck2 className="w-4 h-4" />}
                  >
                    Start Virtual SIP
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => openBuySellModal('BUY', 'fund', selectedFund.id)}
                  >
                    One-Time Virtual Invest
                  </Button>
                  {held && (
                    <Button
                      variant="outline"
                      onClick={() => openBuySellModal('SELL', 'fund', selectedFund.id)}
                    >
                      Redeem Units
                    </Button>
                  )}
                </div>
              </div>

              {/* Educational Explanations */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-1.5">
                  <p className="text-xs font-bold text-[#056C69]">Investment Objective</p>
                  <p className="text-xs text-[#364152] leading-relaxed">
                    {selectedFund.objective}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-1.5">
                  <p className="text-xs font-bold text-[#056C69]">How This Fund Works</p>
                  <p className="text-xs text-[#364152] leading-relaxed">
                    {selectedFund.howItWorks}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-1.5">
                  <p className="text-xs font-bold text-[#056C69]">When Learners Use It</p>
                  <p className="text-xs text-[#364152] leading-relaxed">
                    {selectedFund.idealFor}
                  </p>
                </div>
              </div>

              {/* Illustrative Historical Returns Table */}
              <div className="grid grid-cols-3 gap-3 tabular-nums">
                <div className="p-3.5 rounded-xl border border-[#D9E2E1] text-center">
                  <p className="text-xs text-[#667085]">1Y Illustrative</p>
                  <p className="text-lg font-extrabold text-[#111827] mt-0.5">
                    {selectedFund.cagr1Y}%
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#D9E2E1] text-center">
                  <p className="text-xs text-[#667085]">3Y Illustrative CAGR</p>
                  <p className="text-lg font-extrabold text-[#056C69] mt-0.5">
                    {selectedFund.cagr3Y}%
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-[#D9E2E1] text-center">
                  <p className="text-xs text-[#667085]">5Y Illustrative CAGR</p>
                  <p className="text-lg font-extrabold text-[#056C69] mt-0.5">
                    {selectedFund.cagr5Y}%
                  </p>
                </div>
              </div>
            </Card>
          </div>
        );
      })()}

      {/* ==================== 6.4 SIP LEARNING, CALCULATOR & VIRTUAL PLANNER ==================== */}
      {subTab === 'sip' && (
        <div className="space-y-6">
          {/* Educational Explainer Strip */}
          <Card className="bg-gradient-to-r from-white to-[#F2FAF9] space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#078A84]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#056C69]">
                How Systematic Investment Plans Work
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111827]">
              Small recurring contributions + rupee-cost averaging + time
            </h2>
            <p className="text-xs sm:text-sm text-[#364152] leading-relaxed max-w-3xl">
              A Systematic Investment Plan (SIP) invests a fixed rupee amount at regular
              monthly intervals into a mutual fund. When market NAVs dip, your fixed
              installment automatically purchases more units; over multi-year horizons,
              returns compound on both your principal and prior gains.
            </p>
          </Card>

          {sipCreationBanner && (
            <InlineAlert
              tone={sipCreationBanner.ok ? 'success' : 'error'}
              title={sipCreationBanner.message}
              description={
                sipCreationBanner.tx
                  ? `${sipCreationBanner.tx.learningTakeaway.outcome} — ${sipCreationBanner.tx.learningTakeaway.takeaway}`
                  : undefined
              }
              onDismiss={() => setSipCreationBanner(null)}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Interactive SIP Calculator */}
            <Card className="lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#111827]">
                  SIP Compounding Calculator
                </h3>
                <Badge tone="neutral">Monthly Compounding Formula</Badge>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-[#364152]">Monthly Investment Amount</span>
                    <span className="text-[#111827] font-extrabold tabular-nums">
                      {formatINR(sipMonthly)} / month
                    </span>
                  </div>
                  <input
                    type="range"
                    min={500}
                    max={25000}
                    step={500}
                    value={sipMonthly}
                    onChange={(e) => setSipMonthly(Number(e.target.value))}
                    className="w-full accent-[#078A84] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-[#364152]">Investment Duration</span>
                    <span className="text-[#111827] font-extrabold tabular-nums">
                      {sipDurationYrs} years ({sipDurationYrs * 12} months)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={25}
                    step={1}
                    value={sipDurationYrs}
                    onChange={(e) => setSipDurationYrs(Number(e.target.value))}
                    className="w-full accent-[#078A84] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-[#364152]">
                      Illustrative Expected Annual Return
                    </span>
                    <span className="text-[#056C69] font-extrabold tabular-nums">
                      {sipExpectedRate}% p.a.
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={16}
                    step={0.5}
                    value={sipExpectedRate}
                    onChange={(e) => setSipExpectedRate(Number(e.target.value))}
                    className="w-full accent-[#078A84] cursor-pointer"
                  />
                </div>
              </div>

              {/* Output Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
                <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]">
                  <p className="text-xs text-[#667085]">Total Invested</p>
                  <p className="text-lg font-extrabold text-[#111827] mt-0.5">
                    {formatINR(sipProjection.totalInvested)}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#EEF8F7] border border-[#B6E6E0]">
                  <p className="text-xs text-[#056C69]">Estimated Gains</p>
                  <p className="text-lg font-extrabold text-[#078A84] mt-0.5">
                    +{formatINR(sipProjection.estReturns)}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#111827] text-white">
                  <p className="text-xs text-[#94A3B8]">Projected Value</p>
                  <p className="text-lg font-extrabold mt-0.5">
                    {formatINR(sipProjection.futureValue)}
                  </p>
                </div>
              </div>

              <SipProjectionChart yearlyData={sipProjection.yearlyData} />

              <p className="text-[11px] text-[#667085] flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                Projections assume a constant illustrative rate and are NOT guaranteed
                returns. Actual mutual fund NAVs fluctuate with market conditions.
              </p>
            </Card>

            {/* Right: Create Virtual SIP Plan */}
            <Card className="lg:col-span-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div>
                  <Badge tone="teal">Connected to Virtual Portfolio</Badge>
                  <h3 className="text-lg font-extrabold text-[#111827] mt-2">
                    Create a Virtual SIP Plan
                  </h3>
                  <p className="text-xs text-[#667085] mt-0.5">
                    Launch a simulated monthly SIP using your virtual cash balance (
                    <strong className="text-[#111827] tabular-nums">
                      {formatINR(state.virtualCash)}
                    </strong>{' '}
                    available).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#364152] mb-1.5">
                    Select Sample Mutual Fund
                  </label>
                  <select
                    value={sipSelectedFundId}
                    onChange={(e) => setSipSelectedFundId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D9E2E1] bg-[#F7FAF9] text-[#111827] font-medium focus:outline-none focus:border-[#078A84]"
                  >
                    {activeFunds.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.shortName} ({f.category} · NAV {formatINR(f.currentNav, 2)})
                      </option>
                    ))}
                  </select>
                </div>

                {(() => {
                  const chosen = activeFunds.find((f) => f.id === sipSelectedFundId);
                  if (!chosen) return null;
                  return (
                    <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB] text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#667085]">Category & Risk:</span>
                        <span className="font-bold text-[#111827]">
                          {chosen.category} · {chosen.riskLevel}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#667085]">Monthly Virtual Contribution:</span>
                        <span className="font-bold text-[#056C69] tabular-nums">
                          {formatINR(sipMonthly)} / mo
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#667085]">Plan Duration:</span>
                        <span className="font-bold text-[#111827]">
                          {sipDurationYrs} years
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#667085]">Est. Opening Units Allotted:</span>
                        <span className="font-bold text-[#111827] tabular-nums">
                          {(sipMonthly / chosen.currentNav).toFixed(2)} units
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => setSipReviewModalOpen(true)}
                >
                  Review & Confirm Virtual SIP
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => onJumpToSimulation('sip')}
                >
                  Manage Active Virtual SIPs ({state.sipPlans.length})
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ==================== ORDER MODAL (VIRTUAL BUY / SELL) ==================== */}
      <Modal
        open={!!orderModal?.open}
        onClose={() => setOrderModal(null)}
        title={
          orderModal
            ? `Virtual ${orderModal.side === 'BUY' ? 'Investment' : 'Redemption / Sale'}`
            : 'Virtual Order'
        }
        subtitle="Practice simulation using ₹ virtual capital — no real money involved"
      >
        {orderModal && (() => {
          const stk =
            orderModal.assetType === 'stock'
              ? activeStocks.find((s) => s.id === orderModal.assetId)
              : null;
          const fund =
            orderModal.assetType === 'fund'
              ? activeFunds.find((f) => f.id === orderModal.assetId)
              : null;
          const held = state.holdings.find((h) => h.assetId === orderModal.assetId);

          const unitPrice = stk ? stk.currentPrice : fund ? fund.currentNav : 0;
          const estTotalRupees =
            orderModal.assetType === 'stock'
              ? Math.floor(orderInputAmountOrQty) * unitPrice
              : orderModal.side === 'BUY'
              ? orderInputAmountOrQty
              : orderInputAmountOrQty * unitPrice;

          return (
            <div className="space-y-4">
              {!orderFeedback ? (
                <>
                  <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-[#111827]">
                        {stk?.name ?? fund?.shortName}
                      </p>
                      <p className="text-[#667085]">
                        Illustrative {stk ? 'Price' : 'NAV'}: {formatINR(unitPrice, 2)}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="text-[#667085]">Virtual Cash</p>
                      <p className="font-bold text-[#056C69]">
                        {formatINR(state.virtualCash, 2)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#364152] mb-1.5">
                      {orderModal.assetType === 'stock'
                        ? `Number of Shares to ${orderModal.side}`
                        : orderModal.side === 'BUY'
                        ? 'Virtual Investment Amount (₹)'
                        : `Units to Redeem (Held: ${held?.quantity.toFixed(2) ?? 0})`}
                    </label>
                    <input
                      type="number"
                      min={orderModal.assetType === 'stock' ? 1 : orderModal.side === 'BUY' ? 500 : 1}
                      step={orderModal.assetType === 'stock' ? 1 : orderModal.side === 'BUY' ? 500 : 1}
                      value={orderInputAmountOrQty}
                      onChange={(e) => setOrderInputAmountOrQty(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border border-[#D9E2E1] tabular-nums focus:outline-none focus:border-[#078A84]"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#EEF8F7] border border-[#B6E6E0] flex justify-between items-center text-xs">
                    <span className="font-semibold text-[#056C69]">
                      Estimated Virtual Transaction Value
                    </span>
                    <span className="text-base font-extrabold text-[#111827] tabular-nums">
                      {formatINR(estTotalRupees, 2)}
                    </span>
                  </div>

                  <div className="flex justify-end gap-2.5 pt-2">
                    <Button variant="outline" onClick={() => setOrderModal(null)}>
                      Cancel
                    </Button>
                    <Button variant="primary" onClick={handleConfirmOrder}>
                      Confirm Virtual {orderModal.side}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <InlineAlert
                    tone={orderFeedback.ok ? 'success' : 'error'}
                    title={orderFeedback.message}
                  />

                  {orderFeedback.tx && (
                    <div className="p-4 rounded-2xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-2 text-xs">
                      <p className="font-bold text-[#056C69] flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" /> Simulation Learning Feedback
                      </p>
                      <p>
                        <strong>Decision:</strong>{' '}
                        {orderFeedback.tx.learningTakeaway.decision}
                      </p>
                      <p>
                        <strong>Outcome:</strong>{' '}
                        {orderFeedback.tx.learningTakeaway.outcome}
                      </p>
                      <p className="text-[#364152] leading-relaxed">
                        <strong>Concept:</strong>{' '}
                        {orderFeedback.tx.learningTakeaway.explanation}
                      </p>
                      <p className="font-semibold text-[#111827]">
                        Takeaway: {orderFeedback.tx.learningTakeaway.takeaway}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end gap-2.5">
                    {!orderFeedback.ok && (
                      <Button
                        variant="outline"
                        onClick={() => setOrderFeedback(null)}
                      >
                        Adjust Order
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      onClick={() => {
                        const ok = orderFeedback.ok;
                        setOrderModal(null);
                        if (ok) onJumpToSimulation('overview');
                      }}
                    >
                      {orderFeedback.ok ? 'View in Virtual Portfolio' : 'Close'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* ==================== VIRTUAL SIP CONFIRMATION MODAL ==================== */}
      <Modal
        open={sipReviewModalOpen}
        onClose={() => setSipReviewModalOpen(false)}
        title="Confirm Virtual SIP Plan"
        subtitle="Simulated recurring mutual fund plan — ₹ virtual capital only"
      >
        {(() => {
          const chosen = activeFunds.find((f) => f.id === sipSelectedFundId);
          if (!chosen) return null;
          return (
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#667085]">Selected Mutual Fund</span>
                  <span className="font-bold text-[#111827]">{chosen.shortName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Monthly Virtual Amount</span>
                  <span className="font-bold text-[#056C69] tabular-nums">
                    {formatINR(sipMonthly)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Plan Horizon</span>
                  <span className="font-bold text-[#111827]">{sipDurationYrs} years</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Opening Installment Deducted Now</span>
                  <span className="font-bold text-[#111827] tabular-nums">
                    {formatINR(sipMonthly)} (from {formatINR(state.virtualCash)} cash)
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#667085]">
                Once confirmed, your Virtual SIP appears in the Simulation portfolio where
                you can trigger simulated future monthly contributions anytime.
              </p>

              <div className="flex justify-end gap-2.5">
                <Button
                  variant="outline"
                  onClick={() => setSipReviewModalOpen(false)}
                >
                  Back
                </Button>
                <Button
                  variant="primary"
                  onClick={handleConfirmSipPlan}
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Confirm Virtual SIP
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
