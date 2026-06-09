import React from 'react';
import { useUIStore } from '../../store/uiStore';
import { SegmentControl } from '../ui/SegmentControl';
import { ChartExportButton } from './ChartExportButton';
import { EquityChart } from './EquityChart';
import { PnLHistogram } from './PnLHistogram';
import { WinRateTrend } from './WinRateTrend';
import { HoldingPeriodChart } from './HoldingPeriodChart';

const TABS = [
  { value: 'equity' as const, label: '资金曲线' },
  { value: 'pnl' as const, label: '盈亏分布' },
  { value: 'winrate' as const, label: '胜率趋势' },
  { value: 'holding' as const, label: '持仓天数' },
];

const CHART_IDS: Record<string, string> = {
  equity: 'equityChart',
  pnl: 'pnlHistogram',
  winrate: 'winRateTrend',
  holding: 'holdingPeriod',
};

const CHART_LABELS: Record<string, string> = {
  equity: '资金曲线',
  pnl: '盈亏分布',
  winrate: '胜率趋势',
  holding: '持仓天数分布',
};

export function ChartsSection() {
  const { activeChartTab, setChartTab } = useUIStore();

  return (
    <div style={{
      background: 'var(--panel)', border: '1px solid var(--line)',
      borderRadius: 'var(--radius)', padding: 16, marginBottom: 16, boxShadow: 'var(--shadow)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>📈 图表分析</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <SegmentControl options={TABS} value={activeChartTab} onChange={setChartTab} />
          <ChartExportButton chartId={CHART_IDS[activeChartTab]} filename={CHART_LABELS[activeChartTab]} />
        </div>
      </div>
      <div style={{ height: 220, position: 'relative' }}>
        {activeChartTab === 'equity' && <EquityChart />}
        {activeChartTab === 'pnl' && <PnLHistogram />}
        {activeChartTab === 'winrate' && <WinRateTrend />}
        {activeChartTab === 'holding' && <HoldingPeriodChart />}
      </div>
    </div>
  );
}
