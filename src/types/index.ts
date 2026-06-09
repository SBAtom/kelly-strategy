export interface Theory {
  win: number;
  loss: number;
  b: number;
  a: number;
  risk: number;
}

export interface Order {
  id: string;
  accountId: string;
  symbol: string;
  price: number;
  qty: number;
  openDate: string;
  openBalance: number;
  note: string;
  status: 'open' | 'closed';
  closePrice: number | null;
  closeDate: string | null;
  pnl: number | null;
  pnlPct: number | null;
}

export interface CashEntry {
  id: string;
  accountId: string;
  type: 'in' | 'out';
  amount: number;
  note: string;
  date: string;
}

export interface Account {
  id: string;
  name: string;
  capital: number;
  market: string;      // 市场国别，对应 MARKETS key，默认 'CN'
  theory: Theory;
  createdAt: string;
  isDefault?: boolean; // true = 系统自动创建的占位账户，用户建立真实账户后自动删除
}

export type SortField = 'symbol' | 'openDate' | 'pnl' | 'pnlPct' | 'daysHeld' | 'status';
export type SortDir = 'asc' | 'desc' | null;

export interface SortConfig {
  field: SortField;
  dir: SortDir;
}

export interface Stats {
  total: number;
  wins: number;
  losses: number;
  winRate: number;
  lossRate: number;
  avgWin: number;
  avgLoss: number;
  totalPnl: number;
}
