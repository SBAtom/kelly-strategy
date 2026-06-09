import type { Order } from '../types';
import { today, normDate, downloadFile } from './utils';

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; } else q = false;
      } else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c === '\r') { /* skip */ }
      else cur += c;
    }
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export interface ImportResult {
  orders: Omit<Order, 'id' | 'accountId'>[];
  errors: number[];
}

export function rowsToOrders(text: string, capital: number): ImportResult {
  const rows = parseCSV(text);
  const orders: Omit<Order, 'id' | 'accountId'>[] = [];
  const errors: number[] = [];

  rows.forEach((r, idx) => {
    if (idx === 0 && (r[0] || '').includes('标的')) return;
    const symbol = (r[0] || '').trim();
    const price = parseFloat(r[2]);
    const qty = parseFloat(r[3]);
    if (!symbol || isNaN(price) || isNaN(qty)) { errors.push(idx + 1); return; }
    const openDate = normDate(r[1]) || today();
    const closeDate = normDate(r[4]);
    const closePrice = parseFloat(r[5]);
    const fee = parseFloat(r[7]) || 0;
    const tax = parseFloat(r[8]) || 0;
    const note = (r[9] || '').trim();

    const o: Omit<Order, 'id' | 'accountId'> = {
      symbol, price, qty, openDate, openBalance: capital,
      note, status: 'open', closePrice: null, closeDate: null, pnl: null, pnlPct: null,
    };

    if (closeDate || !isNaN(closePrice)) {
      o.status = 'closed';
      o.closeDate = closeDate || today();
      o.closePrice = isNaN(closePrice) ? price : closePrice;
      let pnl = parseFloat(r[6]);
      if (isNaN(pnl)) pnl = (o.closePrice - price) * qty - fee - tax;
      o.pnl = pnl;
      o.pnlPct = price * qty ? (pnl / (price * qty)) * 100 : 0;
    }
    orders.push(o);
  });

  return { orders, errors };
}

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function exportCSV(orders: Order[], accountName: string): void {
  const head = ['标的', '开仓日期', '开仓价', '数量', '平仓日期', '平仓价', '实际盈亏', '手续费', '税费', '备注'];
  const rows = orders.map((o) =>
    [o.symbol, o.openDate, o.price, o.qty, o.closeDate || '', o.closePrice || '',
      o.pnl === null ? '' : o.pnl, '', '', o.note || ''].map(csvCell).join(',')
  );
  const csv = '﻿' + head.join(',') + '\n' + rows.join('\n');
  downloadFile(`交易记录_${accountName}_${today()}.csv`, csv, 'text/csv');
}

export function downloadTemplate(): void {
  const tpl =
    '标的,开仓日期,开仓价,数量,平仓日期,平仓价,实际盈亏,手续费,税费,备注\n' +
    'AAPL,2025-01-10,180,100,2025-02-20,210,2940,30,30,突破买入\n' +
    '台积电,2025-03-01,580,200,,,,,,持仓中暂未平仓\n';
  downloadFile('交易导入模板.csv', '﻿' + tpl, 'text/csv');
}

export { parseCSV };
