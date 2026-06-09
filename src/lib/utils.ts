// 支持的市场与货币映射
export const MARKETS = {
  CN: { label: 'A股',  currency: 'CNY', symbol: '¥'   },
  US: { label: '美股', currency: 'USD', symbol: '$'   },
  HK: { label: '港股', currency: 'HKD', symbol: 'HK$' },
  TW: { label: '台股', currency: 'TWD', symbol: 'NT$' },
  JP: { label: '日股', currency: 'JPY', symbol: '¥'   },
  EU: { label: '欧股', currency: 'EUR', symbol: '€'   },
  UK: { label: '英股', currency: 'GBP', symbol: '£'   },
  KR: { label: '韩股', currency: 'KRW', symbol: '₩'   },
} as const;

export type MarketCode = keyof typeof MARKETS;

/** 返回市场对应的货币符号，缺省值 '¥'（A股） */
export function marketSymbol(code?: string): string {
  if (!code) return '¥';
  return MARKETS[code as MarketCode]?.symbol ?? '¥';
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function fmt(n: number | null | undefined, d = 0): string {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return Number(n).toLocaleString('zh-CN', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

export function pct(n: number | null, d = 2): string {
  if (n === null || isNaN(n as number)) return '—';
  return (n as number).toFixed(d) + '%';
}

export function daysHeld(open: string, close: string | null): number {
  const d1 = new Date(open);
  const d2 = close ? new Date(close) : new Date();
  return Math.max(0, Math.round((d2.getTime() - d1.getTime()) / 86400000));
}

export function normDate(s: string): string {
  s = (s || '').trim().replace(/\//g, '-');
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return s;
  return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
}

export function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
}

export function downloadFile(name: string, content: string, type: string): void {
  const blob = new Blob([content], { type: type + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
