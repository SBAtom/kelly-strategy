import type { Order, Stats, SortConfig } from '../types';
import { daysHeld } from './utils';

export function ordersInRange(orders: Order[], range: '100' | 'year' | 'all'): Order[] {
  const closed = orders
    .filter((o) => o.status === 'closed')
    .slice()
    .sort((x, y) => new Date(x.closeDate!).getTime() - new Date(y.closeDate!).getTime());

  if (range === '100') return closed.slice(-100);
  if (range === 'year') {
    const cut = new Date();
    cut.setFullYear(cut.getFullYear() - 1);
    return closed.filter((o) => new Date(o.closeDate!) >= cut);
  }
  return closed;
}

export function calcStats(orders: Order[]): Stats {
  const wins = orders.filter((o) => (o.pnl ?? 0) > 0);
  const losses = orders.filter((o) => (o.pnl ?? 0) < 0);
  const total = orders.length;
  const winRate = total ? (wins.length / total) * 100 : 0;
  const lossRate = total ? (losses.length / total) * 100 : 0;
  const avgWin = wins.length ? wins.reduce((s, o) => s + (o.pnlPct ?? 0), 0) / wins.length : 0;
  const avgLoss = losses.length
    ? Math.abs(losses.reduce((s, o) => s + (o.pnlPct ?? 0), 0) / losses.length)
    : 0;
  const totalPnl = orders.reduce((s, o) => s + (o.pnl ?? 0), 0);
  return { total, wins: wins.length, losses: losses.length, winRate, lossRate, avgWin, avgLoss, totalPnl };
}

export function accountBalance(capital: number, orders: Order[], cashEntries: { type: 'in' | 'out'; amount: number }[]): number {
  const realized = orders
    .filter((o) => o.status === 'closed')
    .reduce((s, o) => s + (o.pnl ?? 0), 0);
  const cashNet = cashEntries.reduce((s, c) => s + (c.type === 'in' ? c.amount : -c.amount), 0);
  return capital + realized + cashNet;
}

export function sortOrders(orders: Order[], config: SortConfig): Order[] {
  if (!config.dir) return orders;
  return [...orders].sort((a, b) => {
    let va: number | string = 0;
    let vb: number | string = 0;
    switch (config.field) {
      case 'symbol':
        va = a.symbol.toLowerCase();
        vb = b.symbol.toLowerCase();
        break;
      case 'openDate':
        va = a.openDate;
        vb = b.openDate;
        break;
      case 'pnl':
        va = a.pnl ?? -Infinity;
        vb = b.pnl ?? -Infinity;
        break;
      case 'pnlPct':
        va = a.pnlPct ?? -Infinity;
        vb = b.pnlPct ?? -Infinity;
        break;
      case 'daysHeld':
        va = daysHeld(a.openDate, a.closeDate);
        vb = daysHeld(b.openDate, b.closeDate);
        break;
      case 'status':
        va = a.status;
        vb = b.status;
        break;
    }
    if (va < vb) return config.dir === 'asc' ? -1 : 1;
    if (va > vb) return config.dir === 'asc' ? 1 : -1;
    return 0;
  });
}
