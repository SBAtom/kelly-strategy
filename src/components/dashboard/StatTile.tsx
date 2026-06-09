import React from 'react';
import { Tooltip } from '../ui/Tooltip';

interface Props {
  label: string;
  value: string;
  colorClass?: 'pos' | 'neg';
  tooltip?: string;
}

export function StatTile({ label, value, colorClass, tooltip }: Props) {
  return (
    <div style={{ background: 'var(--panel2)', borderRadius: 8, padding: 10 }}>
      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
        {tooltip ? <Tooltip text={tooltip}>{label} ⓘ</Tooltip> : label}
      </div>
      <div style={{
        fontSize: 18, fontWeight: 700, marginTop: 2,
        color: colorClass === 'pos' ? 'var(--green)' : colorClass === 'neg' ? 'var(--red)' : 'var(--txt)',
      }}>
        {value}
      </div>
    </div>
  );
}
