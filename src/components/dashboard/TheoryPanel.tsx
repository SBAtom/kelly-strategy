import React from 'react';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { useAccountStore } from '../../store/accountStore';
import { useKellyResult } from '../../hooks/useKellyResult';
import { KellyResultBox } from './KellyResultBox';
import { Field } from '../modals/Modal';

export function TheoryPanel() {
  const account = useCurrentAccount();
  const { updateTheory } = useAccountStore();
  const { theoryRaw, theoryAdj, riskPct } = useKellyResult();
  const t = account?.theory;

  if (!t) return null;

  const set = (key: keyof typeof t, val: string) => {
    const n = parseFloat(val);
    const next = { ...t, [key]: isNaN(n) ? 0 : n };
    if (key === 'win') next.loss = parseFloat((100 - n).toFixed(1));
    updateTheory(next);
  };

  return (
    <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 'var(--radius)', padding: 16, boxShadow: 'var(--shadow)' }}>
      <h2 style={{ fontSize: 15, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>🎯 理论策略区</h2>
      <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 12 }}>手动输入你的策略预估参数</div>

      <div style={{ display: 'flex', gap: 10 }}>
        <Field label="胜率 (%)">
          <input style={{ width: '100%' }} type="number" step="0.1" value={t.win} onChange={(e) => set('win', e.target.value)} />
        </Field>
        <Field label="败率 (%)">
          <input style={{ width: '100%' }} type="number" step="0.1" value={t.loss} onChange={(e) => set('loss', e.target.value)} />
        </Field>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <Field label="赔率 / 平均获利率 (%)">
          <input style={{ width: '100%' }} type="number" step="0.1" value={t.b} onChange={(e) => set('b', e.target.value)} />
        </Field>
        <Field label="损失率 / 平均亏损率 (%)">
          <input style={{ width: '100%' }} type="number" step="0.1" value={t.a} onChange={(e) => set('a', e.target.value)} />
        </Field>
      </div>
      <Field label="凯利风险系数 (%) — 调整激进程度">
        <input style={{ width: '100%' }} type="number" step="1" value={t.risk} onChange={(e) => set('risk', e.target.value)} />
      </Field>
      <div style={{ fontSize: 11, color: 'var(--amber)', marginBottom: 8 }}>
        ⚠ 多数专业投资者建议使用 30%–50%（半凯利更稳健）
      </div>

      <KellyResultBox kellyRaw={theoryRaw} kellyAdj={theoryAdj} riskPct={riskPct} mode="theory" />
    </div>
  );
}
