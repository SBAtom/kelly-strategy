/**
 * 台股中文名称本地搜索索引
 *
 * 数据源：FinMind TaiwanStockInfo（无需 API key，直接访问，无 CORS）
 * 策略：首次调用时懒加载全量列表（~4000 支，<200 KB），内存缓存，不重复请求。
 * 搜索：支持股票代码、繁体/简体中文名称模糊匹配。
 */

import type { StockSearchResult } from './stockPrice';

interface TWStockEntry {
  id: string;          // 股票代码，如 "2303"
  name: string;        // 繁体中文名称，如 "聯電"
  type: 'twse' | 'tpex' | string;
}

// 简体 → 繁体 常见字映射（覆盖台股名称中高频出现的字）
const S2T: Record<string, string> = {
  // ── 高频台股名称用字 ──
  '联': '聯', '电': '電', '华': '華', '国': '國', '东': '東',
  '广': '廣', '发': '發', '财': '財', '银': '銀', '证': '證',
  '业': '業', '务': '務', '义': '義', '兴': '興', '长': '長',
  '众': '眾', '创': '創', '动': '動', '统': '統', '经': '經',
  '济': '濟', '贸': '貿', '储': '儲', '货': '貨', '运': '運',
  '输': '輸', '车': '車', '来': '來', '开': '開', '时': '時',
  '书': '書', '报': '報', '导': '導', '线': '線', '络': '絡',
  '网': '網', '数': '數', '码': '碼', '传': '傳', '图': '圖',
  '龙': '龍', '优': '優', '质': '質', '总': '總', '观': '觀',
  '进': '進', '间': '間', '强': '強', '关': '關', '类': '類',
  '简': '簡', '实': '實', '专': '專', '标': '標', '样': '樣',
  '资': '資', '产': '產', '损': '損', '债': '債', '汇': '匯',
  '价': '價', '费': '費', '额': '額', '项': '項', '组': '組',
  '织': '織', '综': '綜', '显': '顯', '获': '獲', '际': '際',
  '规': '規', '则': '則', '纸': '紙', '场': '場', '阳': '陽',
  '风': '風', '兰': '蘭', '丰': '豐', '庆': '慶', '峰': '峯',
  // ── 台股常见公司名补充 ──
  '积': '積', '鸿': '鴻', '纬': '緯', '蓝': '藍', '尔': '爾',
  '赛': '賽', '码': '碼', '晶': '晶', '亿': '億', '鼎': '鼎',
  '碍': '礙', '隽': '雋', '营': '營', '历': '歷', '迈': '邁',
  '拟': '擬', '虑': '慮', '龄': '齡', '纳': '納', '续': '續',
  '纶': '綸', '纺': '紡', '绸': '綢', '编': '編', '纷': '紛',
  '纯': '純', '纲': '綱', '绿': '綠', '维': '維', '绩': '績',
  '绕': '繞', '缘': '緣', '缔': '締', '缝': '縫', '缩': '縮',
  '荣': '榮', '莱': '萊', '莱': '萊', '菱': '菱', '蒙': '蒙',
  '环': '環', '现': '現', '阵': '陣', '队': '隊', '阻': '阻',
  '陕': '陝', '随': '隨', '隐': '隱', '难': '難', '离': '離',
  '际': '際', '陆': '陸', '阶': '階', '障': '障', '雾': '霧',
  '贡': '貢', '贤': '賢', '贬': '貶', '贷': '貸', '贸': '貿',
  '购': '購', '赋': '賦', '赌': '賭', '赐': '賜', '赏': '賞',
  '赞': '贊', '钢': '鋼', '钱': '錢', '钻': '鑽', '铁': '鐵',
  '铜': '銅', '锁': '鎖', '锋': '鋒', '锐': '銳', '锌': '鋅',
  '锡': '錫', '镁': '鎂', '镇': '鎮', '镐': '鎬', '镍': '鎳',
};

/** 将简体字符串转为繁体（未收录的字保持原样） */
function toTraditional(s: string): string {
  return s.split('').map((c) => S2T[c] ?? c).join('');
}

// ─── 缓存状态 ────────────────────────────────────────────────────────────────

let cachedStocks: TWStockEntry[] | null = null;
let fetchPromise: Promise<TWStockEntry[]> | null = null;

async function loadIndex(): Promise<TWStockEntry[]> {
  if (cachedStocks) return cachedStocks;
  // 防止并发重复请求
  if (fetchPromise) return fetchPromise;

  fetchPromise = (async () => {
    try {
      const res = await fetch(
        'https://api.finmindtrade.com/api/v4/data?dataset=TaiwanStockInfo',
        { signal: AbortSignal.timeout(15000) }
      );
      if (!res.ok) return [];
      const data = await res.json();
      const raw: Array<{ stock_id: string; stock_name: string; type: string; date: string }> =
        data?.data ?? [];

      // 去重：同一 stock_id 保留最新 date 的记录
      const map = new Map<string, TWStockEntry>();
      for (const item of raw) {
        const existing = map.get(item.stock_id);
        if (!existing || item.date > existing['_date' as never]) {
          map.set(item.stock_id, {
            id:   item.stock_id,
            name: item.stock_name,
            type: item.type,
          });
          // 暂存 date 用于比较（不对外暴露）
          (map.get(item.stock_id) as TWStockEntry & { _date: string })._date = item.date;
        }
      }

      cachedStocks = Array.from(map.values());
      return cachedStocks;
    } catch {
      return [];
    }
  })();

  return fetchPromise;
}

// 应用启动时预热（非阻塞）
if (typeof window !== 'undefined') {
  loadIndex().catch(() => {/* 预热失败静默处理，实际搜索时会重试 */});
}

// ─── 搜索 ────────────────────────────────────────────────────────────────────

/**
 * 按代码或中文名（简/繁体均可）搜索台股，返回最多 8 条结果
 * 匹配规则：代码前缀 > 名称包含
 */
export async function searchTWStocks(query: string): Promise<StockSearchResult[]> {
  const stocks = await loadIndex();
  if (stocks.length === 0) return [];

  const q = toTraditional(query.trim());
  if (!q) return [];

  // 优先：代码精确前缀匹配
  const byCode = stocks.filter((s) => s.id.startsWith(q));
  // 次之：名称包含匹配
  const byName = stocks.filter(
    (s) => !s.id.startsWith(q) && s.name.includes(q)
  );

  const matched = [...byCode, ...byName].slice(0, 8);

  return matched.map((s) => ({
    symbol:   s.type === 'tpex' ? `${s.id}.TWO` : `${s.id}.TW`,
    name:     s.name,
    exchange: s.type === 'tpex' ? '台灣創業板' : '台灣證交所',
    type:     'EQUITY',
  }));
}

/**
 * 判断查询词是否需要走台股本地搜索
 * 条件：含中文字符，或纯数字（4-6位，可能是台股代码）
 */
export function needsTWSearch(query: string): boolean {
  if (/[一-鿿]/.test(query)) return true;           // 含中文
  if (/^\d{4,6}$/.test(query.trim())) return true;           // 纯数字代码
  return false;
}
