import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { StockSearchResult } from '../../lib/stockPrice';
import { searchStocks } from '../../lib/stockPrice';

interface Props {
  value: string;
  onChange: (v: string) => void;
  /** 用户从下拉选中某条结果时触发，返回 Yahoo Finance 标准代码和名称 */
  onSelect: (symbol: string, name: string) => void;
  placeholder?: string;
  /** 账户市场代码（CN/US/HK/TW/JP…），用于聚焦搜索范围 */
  market?: string;
}

export function StockSearchInput({ value, onChange, onSelect, placeholder, market }: Props) {
  const [results, setResults] = useState<StockSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // 点击组件外部时关闭下拉
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    onChange(v);
    clearTimeout(timerRef.current);
    if (!v.trim()) { setResults([]); setOpen(false); setSearching(false); return; }
    setSearching(true);
    setOpen(true);
    timerRef.current = setTimeout(async () => {
      const res = await searchStocks(v, market);
      setResults(res);
      setSearching(false);
    }, 350);
  }, [onChange, market]);

  const handleSelect = (r: StockSearchResult) => {
    onChange(r.symbol);
    onSelect(r.symbol, r.name);
    setOpen(false);
    setResults([]);
  };

  // 根据市场生成 placeholder 提示（只提示代码，避免误导）
  const defaultPlaceholder = (() => {
    switch (market) {
      case 'CN': return '输入股票代码（如 600519）';
      case 'TW': return '输入股票代码（如 2303）';
      case 'HK': return '输入股票代码（如 0700）';
      case 'US': return '输入股票代码（如 AAPL）';
      case 'JP': return '输入股票代码（如 7203）';
      default:   return '输入股票代码';
    }
  })();

  const showDropdown = open && (searching || results.length > 0);

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <input
        style={{ width: '100%' }}
        value={value}
        onChange={handleChange}
        onFocus={() => { if (results.length > 0) setOpen(true); }}
        placeholder={placeholder ?? defaultPlaceholder}
        autoComplete="off"
        spellCheck={false}
      />

      {showDropdown && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 400,
          background: 'var(--panel)', border: '1px solid var(--line)',
          borderRadius: 10, boxShadow: 'var(--shadow)',
          maxHeight: 300, overflowY: 'auto',
        }}>
          {searching ? (
            <div style={{ padding: '10px 14px', color: 'var(--muted)', fontSize: 12 }}>
              搜索中…
            </div>
          ) : results.length === 0 ? (
            <div style={{ padding: '10px 14px', color: 'var(--muted)', fontSize: 12 }}>
              无匹配结果，可直接输入代码
            </div>
          ) : (
            results.map((r) => (
              <div
                key={r.symbol}
                onMouseDown={() => handleSelect(r)}
                style={{
                  padding: '9px 14px', cursor: 'pointer',
                  borderBottom: '1px solid var(--line)',
                  display: 'flex', alignItems: 'center', gap: 10,
                  transition: 'background 0.1s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--panel2)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <span style={{
                  fontWeight: 700, fontSize: 13, minWidth: 90,
                  color: 'var(--accent)', fontFamily: 'monospace',
                }}>
                  {r.symbol}
                </span>
                <span style={{ flex: 1, fontSize: 12, color: 'var(--txt)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {r.name}
                </span>
                <span style={{
                  fontSize: 10, color: 'var(--muted)', background: 'var(--panel2)',
                  padding: '2px 6px', borderRadius: 4, whiteSpace: 'nowrap',
                  border: '1px solid var(--line)',
                }}>
                  {r.exchange || r.type}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
