/**
 * 股票实时价格模块
 *
 * 数据源：
 *  - 搜索：Yahoo Finance v1/finance/search（全市场）
 *    台股搜索结果中文名由 CNYES 并行补充
 *  - 报价：Yahoo Finance v8/finance/chart（全市场，v7 已需认证故改用 v8）
 *  - 中文名 + 台股备用报价：鉅亨網 CNYES ws.api.cnyes.com（无需代理，直接访问）
 *  - 报价 fallback A股/港股：腾讯财经 qt.gtimg.cn
 *  - 报价 fallback 台股（二级）：台湾证交所 TWSE mis.twse.com.tw
 *
 * Vite proxy 路径（仅代理无 CORS 支持的来源）：
 *  /api/yf      → https://query1.finance.yahoo.com
 *  /api/tencent → http://qt.gtimg.cn
 *  /api/twse    → https://mis.twse.com.tw
 */

import { searchTWStocks, needsTWSearch } from './twStockIndex';
import { searchAStocks } from './cnStockIndex';

export interface StockSearchResult {
  symbol: string;    // Yahoo Finance 标准代码，如 AAPL / 600519.SS / 0700.HK / 2303.TW
  name: string;      // 公司/基金简称（台股已替换为中文名）
  exchange: string;  // 交易所名称
  type: string;      // EQUITY / ETF / INDEX 等
}

export interface StockQuote {
  symbol: string;
  price: number;
  currency: string;
  name: string;      // 台股已为中文名
  source: 'yahoo' | 'tencent' | 'cnyes' | 'twse';
}

// ─── 工具函数 ────────────────────────────────────────────────────────────────

/** 判断是否为台股（Yahoo 后缀 .TW 为上市，.TWO 为上柜） */
function isTaiwanStock(symbol: string): boolean {
  const u = symbol.toUpperCase();
  return u.endsWith('.TW') || u.endsWith('.TWO');
}

/**
 * 将 Yahoo Finance 台股代码转换为 CNYES symbol
 * 2303.TW  → { market: 'TWS', code: '2303' }（上市）
 * 6488.TWO → { market: 'OTC', code: '6488' }（上柜）
 */
function toCNYESSymbol(symbol: string): { market: string; code: string } | null {
  const u = symbol.toUpperCase();
  if (u.endsWith('.TWO')) return { market: 'OTC', code: symbol.slice(0, -4) };
  if (u.endsWith('.TW'))  return { market: 'TWS', code: symbol.slice(0, -3) };
  return null;
}

/**
 * 将 Yahoo Finance 代码转换为腾讯财经代码
 * 600519.SS → sh600519 | 000001.SZ → sz000001 | 0700.HK → hk00700
 * 返回 null 表示此代码不支持腾讯源（US/JP/TW/EU 等）
 */
function toTencentCode(symbol: string): string | null {
  const u = symbol.toUpperCase();
  if (u.endsWith('.SS')) return 'sh' + symbol.slice(0, -3);
  if (u.endsWith('.SZ')) return 'sz' + symbol.slice(0, -3);
  if (u.endsWith('.HK')) {
    // 港股代码补足 5 位，如 700.HK → hk00700
    const code = symbol.slice(0, -3).replace(/^0+/, '');
    return 'hk' + code.padStart(5, '0');
  }
  return null;
}

// ─── 搜索 ────────────────────────────────────────────────────────────────────

// 市场代码 → Yahoo 交易所后缀（用于过滤 Yahoo 搜索结果）
const MARKET_SUFFIXES: Record<string, string[]> = {
  HK: ['.HK'],
  JP: ['.T', '.OS'],
  KR: ['.KS', '.KQ'],
  EU: ['.DE', '.PA', '.AS', '.MI', '.MC', '.BR', '.LS', '.HE', '.ST', '.CO', '.OL'],
  UK: ['.L'],
};

/**
 * 按代码或名称搜索股票，返回候选列表（最多 8 条）
 *
 * @param query  用户输入（代码 / 中文名 / 英文名）
 * @param market 当前账户市场代码（CN/US/HK/TW/JP/EU/UK/KR），不传则搜全市场
 *
 * 搜索策略（按市场）：
 *  CN → A 股静态索引（中文名精确匹配）+ 腾讯动态补全
 *  TW → FinMind 台股索引（中文名）+ Yahoo 补充
 *  HK/JP/KR/EU/UK → Yahoo Finance（按交易所后缀过滤）
 *  US / 无 → Yahoo Finance 全市场
 */
export async function searchStocks(query: string, market?: string): Promise<StockSearchResult[]> {
  if (!query.trim()) return [];

  // ── A 股（CN）──
  if (market === 'CN') {
    return searchCNStocks(query);
  }

  // ── 台股（TW）──
  if (market === 'TW') {
    const useTW = needsTWSearch(query);
    const [yahooRes, twRes] = await Promise.all([
      searchYahoo(query),
      useTW ? searchTWStocks(query) : Promise.resolve([] as StockSearchResult[]),
    ]);
    const twSyms = new Set(twRes.map((r) => r.symbol));
    const merged = [...twRes, ...yahooRes.filter((r) => isTaiwanStock(r.symbol) && !twSyms.has(r.symbol))].slice(0, 8);
    const yahooTW = merged.filter((r) => isTaiwanStock(r.symbol) && !twSyms.has(r.symbol));
    if (yahooTW.length > 0) {
      const nameMap = await fetchCNYESNames(yahooTW.map((r) => r.symbol));
      for (const r of merged) { if (nameMap[r.symbol]) r.name = nameMap[r.symbol]; }
    }
    return merged;
  }

  // ── 特定后缀市场（HK/JP/KR/EU/UK）──
  if (market && MARKET_SUFFIXES[market]) {
    const suffixes = MARKET_SUFFIXES[market];
    const all = await searchYahoo(query);
    const filtered = all.filter((r) => suffixes.some((s) => r.symbol.toUpperCase().endsWith(s.toUpperCase())));
    return filtered.slice(0, 8);
  }

  // ── 美股 / 全市场（US 或不指定）──
  return searchYahoo(query);
}

/** Yahoo Finance 通用搜索（不过滤市场） */
async function searchYahoo(query: string): Promise<StockSearchResult[]> {
  const url = `/api/yf/v1/finance/search?q=${encodeURIComponent(query)}`
    + `&quotesCount=8&newsCount=0&listsCount=0&enableFuzzyQuery=true`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data = await res.json();
    return ((data.quotes ?? []) as Record<string, string>[])
      .filter((q) => q.quoteType === 'EQUITY' || q.quoteType === 'ETF')
      .map((q) => ({
        symbol:   q.symbol   ?? '',
        name:     q.shortname ?? q.longname ?? q.symbol ?? '',
        exchange: q.exchDisp  ?? q.exchange  ?? '',
        type:     q.quoteType ?? '',
      }))
      .filter((r) => r.symbol.length > 0);
  } catch {
    return [];
  }
}

/**
 * A 股搜索：
 *  - 中文输入 → 静态索引（常用股）
 *  - 数字输入 → 腾讯动态查询（覆盖全市场）
 *  - 混合输入 → 静态索引为主
 */
async function searchCNStocks(query: string): Promise<StockSearchResult[]> {
  // searchAStocks 已是 async（含动态查询逻辑），直接调用即可
  return searchAStocks(query);
}

/**
 * 并行查询多支台股的 CNYES 中文名
 * 返回 { symbol → 中文名 } 的 Map
 */
async function fetchCNYESNames(symbols: string[]): Promise<Record<string, string>> {
  const entries = await Promise.allSettled(
    symbols.map(async (sym) => {
      const cn = toCNYESSymbol(sym);
      if (!cn) return null;
      const name = await fetchCNYESName(cn.market, cn.code);
      return name ? [sym, name] as [string, string] : null;
    })
  );
  const map: Record<string, string> = {};
  for (const r of entries) {
    if (r.status === 'fulfilled' && r.value) {
      map[r.value[0]] = r.value[1];
    }
  }
  return map;
}

// ─── 报价 ────────────────────────────────────────────────────────────────────

/**
 * Yahoo Finance v8 chart 报价（全市场）
 * v7/finance/quote 已返回 401，改用 v8/finance/chart/{symbol}
 * meta.regularMarketPrice 包含最新成交价
 */
async function fetchYahooQuote(symbol: string): Promise<StockQuote | null> {
  const url = `/api/yf/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta || meta.regularMarketPrice == null) return null;
    return {
      symbol:   meta.symbol    ?? symbol,
      price:    meta.regularMarketPrice as number,
      currency: meta.currency  ?? '',
      name:     meta.shortName ?? meta.longName ?? '',
      source:   'yahoo',
    };
  } catch {
    return null;
  }
}

/**
 * 腾讯财经实时报价（仅 A股 / 港股）
 * 响应格式：v_sh600519="1~贵州茅台~600519~1750.00~..."
 * 字段 3（index 3）为当前价格，字段 1 为股票名称（中文）
 */
async function fetchTencentQuote(tencentCode: string): Promise<StockQuote | null> {
  const url = `/api/tencent/q=${encodeURIComponent(tencentCode)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    // 腾讯返回 GB2312，必须用 arrayBuffer + TextDecoder('gbk') 正确解码中文名
    const buf = await res.arrayBuffer();
    const text = new TextDecoder('gbk').decode(buf);
    const match = text.match(/"([^"]+)"/);
    if (!match) return null;
    const parts = match[1].split('~');
    // parts[1]=名称 parts[3]=当前价 parts[4]=昨收
    const price = parseFloat(parts[3] ?? '');
    if (isNaN(price) || price <= 0) return null;
    const name = parts[1] ?? tencentCode;
    const currency = tencentCode.startsWith('hk') ? 'HKD' : 'CNY';
    return { symbol: tencentCode, price, currency, name, source: 'tencent' };
  } catch {
    return null;
  }
}

/**
 * 查询鉅亨網（CNYES）中文股票名称
 * 上市：market='TWS'，上柜：market='OTC'
 * field 200009 = 中文简称，如 "聯電" / "台積電" / "鴻海"
 */
async function fetchCNYESName(market: string, code: string): Promise<string | null> {
  const url = `https://ws.api.cnyes.com/ws/api/v1/quote/quotes/${market}:${code}:STOCK`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.data?.[0]?.['200009'] as string) || null;
  } catch {
    return null;
  }
}

/**
 * 鉅亨網（CNYES）完整报价（中文名 + 价格，无需 Vite proxy）
 * 作为台股 Yahoo Finance 失败时的主要备用源
 */
async function fetchCNYESQuote(market: string, code: string, origSymbol: string): Promise<StockQuote | null> {
  const url = `https://ws.api.cnyes.com/ws/api/v1/quote/quotes/${market}:${code}:STOCK`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const data = await res.json();
    const item = data?.data?.[0];
    if (!item) return null;
    const price = item['6'] as number;
    if (!price || price <= 0) return null;
    const name = (item['200009'] as string) || code;
    return { symbol: origSymbol, price, currency: 'TWD', name, source: 'cnyes' };
  } catch {
    return null;
  }
}

/**
 * 台湾证交所（TWSE）实时报价（台股二级备用源，名称为英文）
 * 上市：ex=tse，上柜：ex=otc
 * 响应 msgArray[0].z = 当前价（非交易时间为 '-'），退化读昨收 y
 */
async function fetchTWSEQuote(ex: string, code: string, origSymbol: string): Promise<StockQuote | null> {
  const url = `/api/twse/stock/api/getStockInfo.jsp?ex_ch=${ex}_${code}.tw&json=1&delay=0`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const data = await res.json();
    const item = data?.msgArray?.[0];
    if (!item) return null;
    const rawPrice = item.z !== '-' ? item.z : item.y;
    const price = parseFloat(rawPrice ?? '');
    if (isNaN(price) || price <= 0) return null;
    return {
      symbol: origSymbol,
      price,
      currency: 'TWD',
      name: item.n ?? code,
      source: 'twse',
    };
  } catch {
    return null;
  }
}

/**
 * 获取股票最新报价
 *
 * 策略：
 *  1. Yahoo Finance v8（全市场价格）
 *     - 台股额外并行查 CNYES 补充中文名
 *  2. Yahoo 失败时按市场使用专属备用源：
 *     - A股 / 港股  → 腾讯财经（中文名 + 价格）
 *     - 台股        → CNYES（中文名 + 价格）→ TWSE（价格，英文名兜底）
 */
export async function fetchQuote(symbol: string): Promise<StockQuote | null> {
  const cnyes = toCNYESSymbol(symbol);

  if (cnyes) {
    // 台股：Yahoo 价格 + CNYES 中文名 并行请求
    const [yahoo, chineseName] = await Promise.all([
      fetchYahooQuote(symbol),
      fetchCNYESName(cnyes.market, cnyes.code),
    ]);
    if (yahoo) {
      if (chineseName) yahoo.name = chineseName;
      return yahoo;
    }
    // Yahoo 失败：CNYES（价格 + 中文名）→ TWSE（兜底）
    const cnyesQuote = await fetchCNYESQuote(cnyes.market, cnyes.code, symbol);
    if (cnyesQuote) return cnyesQuote;
    const twEx = cnyes.market === 'OTC' ? 'otc' : 'tse';
    return fetchTWSEQuote(twEx, cnyes.code, symbol);
  }

  // 非台股：Yahoo 优先
  const yahoo = await fetchYahooQuote(symbol);
  if (yahoo) return yahoo;

  // A股 / 港股 fallback：腾讯财经
  const tencentCode = toTencentCode(symbol);
  if (tencentCode) return fetchTencentQuote(tencentCode);

  return null;
}
