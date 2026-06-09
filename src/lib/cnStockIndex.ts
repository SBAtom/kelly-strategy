/**
 * A 股代码查询模块
 *
 * 设计原则：诚实可靠
 * - 仅支持 6 位股票代码输入（如 600519、002594）
 * - 输入代码后通过腾讯财经 API 实时查询中文名和最新价格
 * - 不承诺中文名搜索（因为受海外 IP 限制无法覆盖全市场）
 *
 * 代码格式：
 *   上交所：600xxx, 601xxx, 603xxx, 605xxx, 688xxx（Yahoo 后缀 .SS）
 *   深交所：000xxx, 001xxx, 002xxx, 003xxx, 300xxx, 301xxx（Yahoo 后缀 .SZ）
 */

import type { StockSearchResult } from './stockPrice';

// 简单的内存缓存，避免重复查询同一代码
const queryCache = new Map<string, string>();

/** 将 6 位 A 股代码转为 Yahoo Finance 后缀格式 */
export function toYahooSymbol(code: string): string {
  return code.startsWith('6') ? `${code}.SS` : `${code}.SZ`;
}

/**
 * 从腾讯财经查询单支股票的中文名（仅支持 6 位代码）
 */
async function queryTencentName(code: string): Promise<string | null> {
  // 检查缓存
  if (queryCache.has(code)) {
    return queryCache.get(code) || null;
  }

  const prefix = code.startsWith('6') ? 'sh' : 'sz';
  const url = `/api/tencent/q=${prefix}${code}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const text = new TextDecoder('gbk').decode(buf);
    const match = text.match(/"([^"]+)"/);
    if (!match) return null;
    const parts = match[1].split('~');
    const name = parts[1];
    if (name) {
      queryCache.set(code, name);
      return name;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * 搜索 A 股：仅支持 6 位股票代码
 * - 输入必须是 6 位纯数字
 * - 从腾讯财经实时查询中文名
 * - 任何有效代码都能查到
 */
export async function searchAStocks(query: string): Promise<StockSearchResult[]> {
  const q = query.trim();

  // 仅接受 6 位纯数字代码
  if (!/^\d{6}$/.test(q)) {
    return [];
  }

  const name = await queryTencentName(q);
  if (!name) {
    return [];
  }

  return [{
    symbol:   toYahooSymbol(q),
    name,
    exchange: q.startsWith('6') ? '上交所' : '深交所',
    type:     'EQUITY',
  }];
}
