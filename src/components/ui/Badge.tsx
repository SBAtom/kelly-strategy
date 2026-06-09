import React from 'react';

type BadgeType = 'open' | 'win' | 'loss';

const styles: Record<BadgeType, React.CSSProperties> = {
  open: { background: '#dbeafe', color: '#1d4ed8', border: '1px solid #bfdbfe' },
  win:  { background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0' },
  loss: { background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca' },
};

export function Badge({ type }: { type: BadgeType }) {
  const labels = { open: '持仓中', win: '盈利', loss: '亏损' };
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 20,
      fontSize: 11, fontWeight: 600, ...styles[type],
    }}>
      {labels[type]}
    </span>
  );
}
