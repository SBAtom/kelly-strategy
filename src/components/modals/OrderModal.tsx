import React, { useState } from 'react';
import { Modal, ModalActions, Field } from './Modal';
import { Button } from '../ui/Button';
import { StockSearchInput } from '../ui/StockSearchInput';
import { useAccountStore } from '../../store/accountStore';
import { useUIStore } from '../../store/uiStore';
import { useStats } from '../../hooks/useStats';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { today, fmt, pct } from '../../lib/utils';
import { fetchQuote } from '../../lib/stockPrice';

export function OrderModal() {
  const { openModal, closeModal } = useUIStore();
  const { addOrder } = useAccountStore();
  const { balance } = useStats();
  const account = useCurrentAccount();

  const [symbol, setSymbol] = useState('');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const [priceLoading, setPriceLoading] = useState(false);
  const [priceError, setPriceError] = useState('');

  const isOpen = openModal === 'order';

  const p = parseFloat(price);
  const q = parseFloat(qty);
  const cost = p && q ? p * q : 0;
  const costHint = cost && balance
    ? `成本 ${fmt(cost, 0)} ｜ 占当前余额 ${pct(cost / balance * 100, 1)}`
    : '';

  /** 获取最新报价并填入价格框 */
  const loadPrice = async (sym: string) => {
    if (!sym.trim()) return;
    setPriceLoading(true);
    setPriceError('');
    const quote = await fetchQuote(sym.trim());
    setPriceLoading(false);
    if (quote) {
      setPrice(String(quote.price));
      setPriceError('');
    } else {
      setPriceError('未能获取报价，请手动输入');
    }
  };

  /** 从搜索下拉选中股票时：填入代码并自动拉取报价 */
  const handleSelectStock = (sym: string, _name: string) => {
    setSymbol(sym);
    loadPrice(sym);
  };

  const handleCreate = async () => {
    if (!symbol.trim()) { alert('请输入标的'); return; }
    if (isNaN(p) || p <= 0 || isNaN(q) || q <= 0) { alert('请输入有效价格与数量'); return; }
    await addOrder({
      symbol: symbol.trim(), price: p, qty: q,
      openDate: date || today(), openBalance: balance,
      note, status: 'open', closePrice: null, closeDate: null, pnl: null, pnlPct: null,
    });
    setSymbol(''); setPrice(''); setQty(''); setDate(today()); setNote('');
    setPriceError('');
    closeModal();
  };

  return (
    <Modal isOpen={isOpen} onClose={closeModal} title="新增订单">
      <Field label="标的代码 / 名称">
        <StockSearchInput
          value={symbol}
          onChange={setSymbol}
          onSelect={handleSelectStock}
          market={account?.market}
        />
      </Field>

      {/* 价格与数量 */}
      <div style={{ display: 'flex', gap: 10 }}>
        <Field label="开仓价格">
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input
              style={{ flex: 1, minWidth: 0 }}
              type="number" step="any"
              value={price}
              onChange={(e) => { setPrice(e.target.value); setPriceError(''); }}
              placeholder={priceLoading ? '获取中…' : ''}
              disabled={priceLoading}
            />
            {/* 手动刷新价格按钮 */}
            <button
              title="获取最新报价"
              onClick={() => loadPrice(symbol)}
              disabled={priceLoading || !symbol.trim()}
              style={{
                padding: '0 8px', height: 36, borderRadius: 8, border: '1.5px solid var(--line)',
                background: 'var(--panel)', cursor: 'pointer', fontSize: 15,
                color: priceLoading ? 'var(--muted)' : 'var(--accent)',
                opacity: (!symbol.trim()) ? 0.4 : 1,
                transition: '0.15s',
              }}
            >
              {priceLoading ? '…' : '🔄'}
            </button>
          </div>
          {priceError && (
            <div style={{ fontSize: 11, color: 'var(--red)', marginTop: 3 }}>{priceError}</div>
          )}
        </Field>
        <Field label="数量（股）">
          <input style={{ width: '100%' }} type="number" step="any" value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
      </div>

      {costHint && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: -4, marginBottom: 10 }}>{costHint}</div>}

      <Field label="开仓日期">
        <input style={{ width: '100%' }} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="备注（买入理由、市场情绪等）">
        <textarea style={{ width: '100%' }} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>

      <ModalActions>
        <Button variant="ghost" onClick={closeModal}>取消</Button>
        <Button variant="primary" onClick={handleCreate}>新增</Button>
      </ModalActions>
    </Modal>
  );
}
