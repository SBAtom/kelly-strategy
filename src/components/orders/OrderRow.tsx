import React from 'react';
import type { Order } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { fmt, pct, daysHeld } from '../../lib/utils';

interface Props {
  order: Order;
  onClose: (id: string) => void;
  onDelete: (id: string) => void;
  isPendingDelete?: boolean;
  currencySymbol?: string;
}

export function OrderRow({ order: o, onClose, onDelete, isPendingDelete, currencySymbol = '¥' }: Props) {
  const cost = o.price * o.qty;
  const ratio = o.openBalance ? (cost / o.openBalance) * 100 : 0;

  if (o.status === 'open') {
    return (
      <tr style={{ opacity: isPendingDelete ? 0.3 : 1 }}>
        <td><b>{o.symbol}</b></td>
        <td><Badge type="open" /></td>
        <td>{fmt(o.price, 2)}</td>
        <td>{fmt(o.qty, 0)}</td>
        <td>{pct(ratio, 1)}</td>
        <td>—</td><td>—</td><td>—</td>
        <td>{daysHeld(o.openDate, null)}</td>
        <td style={{ maxWidth: 160, whiteSpace: 'normal', color: 'var(--muted)', fontSize: 12, textAlign: 'left' }}>{o.note || ''}</td>
        <td><Button variant="green" size="sm" onClick={() => onClose(o.id)}>平仓</Button></td>
      </tr>
    );
  }

  const win = (o.pnl ?? 0) >= 0;
  return (
    <tr style={{ opacity: isPendingDelete ? 0.3 : 0.85 }}>
      <td><b>{o.symbol}</b></td>
      <td><Badge type={win ? 'win' : 'loss'} /></td>
      <td>{fmt(o.price, 2)}</td>
      <td>{fmt(o.qty, 0)}</td>
      <td>{pct(ratio, 1)}</td>
      <td>{fmt(o.closePrice, 2)}</td>
      <td className={win ? 'pos' : 'neg'}>{win ? '+' : ''}{currencySymbol}{fmt(o.pnl, 0)}</td>
      <td className={win ? 'pos' : 'neg'}>{win ? '+' : ''}{pct(o.pnlPct, 2)}</td>
      <td>{daysHeld(o.openDate, o.closeDate)}</td>
      <td style={{ maxWidth: 160, whiteSpace: 'normal', color: 'var(--muted)', fontSize: 12, textAlign: 'left' }}>{o.note || ''}</td>
      <td><Button variant="ghost" size="sm" onClick={() => onDelete(o.id)}>删除</Button></td>
    </tr>
  );
}
