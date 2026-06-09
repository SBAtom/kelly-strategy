import React from 'react';
import { useStats } from '../../hooks/useStats';
import { useKellyResult } from '../../hooks/useKellyResult';
import { useUIStore } from '../../store/uiStore';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { SegmentControl } from '../ui/SegmentControl';
import { StatTile } from './StatTile';
import { KellyResultBox } from './KellyResultBox';
import { fmt, pct, marketSymbol } from '../../lib/utils';

const RANGE_OPTIONS = [
  { value: '100' as const, label: '最近100笔' },
  { value: 'year' as const, label: '过去一年' },
  { value: 'all' as const, label: '所有历史' },
];

const TOOLTIPS = {
  balance: '启动资金 + 所有已平仓盈亏 + 净入出金',
  total: '当前区间内的已平仓交易笔数',
  winrate: '盈利笔数 / 总笔数',
  wl: '盈利笔数 / 亏损笔数',
  avgwin: '所有盈利交易的平均盈亏百分比',
  avgloss: '所有亏损交易的平均亏损百分比（绝对值）',
};

export function ActualPanel() {
  const { stats, balance } = useStats();
  const { dynRaw, dynAdj, suggestedAmount, riskPct } = useKellyResult();
  const { activeRange, setRange } = useUIStore();
  const account = useCurrentAccount();
  const sym = marketSymbol(account?.market);  // 货币符号，如 ¥ $ HK$

  const hasData = stats.total > 0;

  return (
    <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 'var(--radius)', padding: 16, boxShadow: 'var(--shadow)' }}>
      <h2 style={{ fontSize: 15, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>📊 实际绩效区</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500, textTransform: 'uppercase' }}>绩效计算区间</span>
        <SegmentControl options={RANGE_OPTIONS} value={activeRange} onChange={setRange} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
        <StatTile label="账户余额" value={`${sym} ${fmt(balance, 0)}`} tooltip={TOOLTIPS.balance} />
        <StatTile label="总成交笔数" value={hasData ? String(stats.total) : '—'} tooltip={TOOLTIPS.total} />
        <StatTile
          label="实际胜率 / 败率"
          value={hasData ? `${pct(stats.winRate, 1)} / ${pct(stats.lossRate, 1)}` : '—'}
          tooltip={TOOLTIPS.winrate}
        />
        <StatTile
          label="盈利 / 亏损 笔数"
          value={hasData ? `${stats.wins} / ${stats.losses}` : '—'}
          tooltip={TOOLTIPS.wl}
        />
        <StatTile
          label="平均获利率"
          value={stats.wins > 0 ? '+' + pct(stats.avgWin, 2) : '—'}
          colorClass="pos"
          tooltip={TOOLTIPS.avgwin}
        />
        <StatTile
          label="平均亏损率"
          value={stats.losses > 0 ? '−' + pct(stats.avgLoss, 2) : '—'}
          colorClass="neg"
          tooltip={TOOLTIPS.avgloss}
        />
      </div>

      <KellyResultBox
        kellyRaw={dynRaw}
        kellyAdj={dynAdj}
        riskPct={riskPct}
        mode="actual"
        balance={balance}
        suggestedAmount={suggestedAmount}
        noData={!hasData}
        currencySymbol={sym}
      />
    </div>
  );
}
