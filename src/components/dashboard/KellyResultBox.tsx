import React from 'react';
import { fmt, pct } from '../../lib/utils';

interface Props {
  kellyRaw: number | null;
  kellyAdj: number | null;
  riskPct: number;
  mode: 'theory' | 'actual';
  balance?: number;
  suggestedAmount?: number | null;
  noData?: boolean;
  currencySymbol?: string;  // 货币符号，由父组件从账户 market 派生
}

export function KellyResultBox({ kellyRaw, kellyAdj, riskPct, mode, balance, suggestedAmount, noData, currencySymbol = '¥' }: Props) {
  const isNegative = kellyRaw !== null && kellyRaw < 0;
  const isValid = kellyRaw !== null && !noData;

  const borderColor = isNegative ? '#fca5a5' : '#bfdbfe';
  const bgGradient = isNegative
    ? 'linear-gradient(135deg,#fff5f5,#fef2f2)'
    : 'linear-gradient(135deg,#eff6ff,#f0f7ff)';

  return (
    <div style={{
      background: bgGradient,
      border: `1.5px solid ${borderColor}`,
      borderRadius: 10, padding: 14, marginTop: 12,
      boxShadow: '0 1px 4px rgba(37,99,235,0.06)',
    }}>
      {isNegative ? (
        <div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            {mode === 'theory' ? '理论凯利建议比例' : '动态凯利建议比例'}
          </div>
          <div style={{ color: 'var(--red)', fontSize: 20, fontWeight: 800, marginTop: 4 }}>
            ⚠ 不建议入场
          </div>
          <div style={{ fontSize: 11, color: '#b91c1c', marginTop: 4 }}>
            凯利值 = {pct(kellyRaw * 100)}，期望收益为负，请检查策略参数
          </div>
        </div>
      ) : mode === 'actual' ? (
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>动态凯利建议比例</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--accent)', marginTop: 2 }}>
              {noData ? <span style={{ fontSize: 15, color: 'var(--muted)' }}>需要平仓数据</span> : isValid ? pct((kellyRaw ?? 0) * 100) : '—'}
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>下次开仓建议金额</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--green)', marginTop: 2 }}>
              {suggestedAmount != null ? <>{currencySymbol}{fmt(suggestedAmount, 0)}</> : '—'}
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>理论凯利建议比例</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--accent)', marginTop: 2 }}>
            {isValid ? pct((kellyRaw ?? 0) * 100) : '—'}
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            应用风险系数 {riskPct}% 后：{kellyAdj != null ? pct(kellyAdj * 100) : '—'}
          </div>
        </div>
      )}
      {mode === 'actual' && !isNegative && isValid && (
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8, borderTop: '1px solid #dbeafe', paddingTop: 8 }}>
          {currencySymbol}{fmt(balance, 0)} × {pct((kellyRaw ?? 0) * 100)} × {riskPct}% = {suggestedAmount != null ? <>{currencySymbol}{fmt(suggestedAmount, 0)}</> : '—'}
        </div>
      )}
    </div>
  );
}
