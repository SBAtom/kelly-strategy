import React, { useState, useEffect } from 'react';
import { Modal, ModalActions, Field } from './Modal';
import { Button } from '../ui/Button';
import { useAccountStore } from '../../store/accountStore';
import { useUIStore } from '../../store/uiStore';
import { today, fmt } from '../../lib/utils';
import { fetchQuote } from '../../lib/stockPrice';

export function CloseOrderModal() {
  const { openModal, closingOrderId, closeModal } = useUIStore();
  const { orders, closeOrder } = useAccountStore();

  const [closePrice, setClosePrice] = useState('');
  const [closeDate, setCloseDate] = useState(today());
  const [pnl, setPnl] = useState('');
  const [priceLoading, setPriceLoading] = useState(false);
  const [priceError, setPriceError] = useState('');

  const isOpen = openModal === 'closeOrder';
  const order = orders.find((o) => o.id === closingOrderId);

  useEffect(() => {
    if (isOpen) {
      setClosePrice(''); setCloseDate(today()); setPnl('');
      setPriceError(''); setPriceLoading(false);
    }
  }, [isOpen]);

  /** 拉取当前标的最新报价 */
  const loadPrice = async () => {
    if (!order) return;
    setPriceLoading(true);
    setPriceError('');
    const quote = await fetchQuote(order.symbol);
    setPriceLoading(false);
    if (quote) {
      setClosePrice(String(quote.price));
    } else {
      setPriceError('未能获取报价，请手动输入');
    }
  };

  const handleConfirm = async () => {
    if (!order) return;
    const cp = parseFloat(closePrice);
    if (isNaN(cp) || cp <= 0) { alert('请输入平仓价格'); return; }
    let pnlVal = parseFloat(pnl);
    if (isNaN(pnlVal)) pnlVal = (cp - order.price) * order.qty;
    await closeOrder(order.id, { closePrice: cp, closeDate: closeDate || today(), pnl: pnlVal });
    closeModal();
  };

  const cost = order ? order.price * order.qty : 0;

  return (
    <Modal isOpen={isOpen} onClose={closeModal} title="平仓">
      {order && (
        <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>
          {order.symbol}｜开仓价 {fmt(order.price, 2)} × {fmt(order.qty, 0)} 股，成本 {fmt(cost, 0)}
        </div>
      )}

      <Field label="平仓价格">
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            style={{ flex: 1, minWidth: 0 }}
            type="number" step="any"
            value={closePrice}
            onChange={(e) => { setClosePrice(e.target.value); setPriceError(''); }}
            placeholder={priceLoading ? '获取中…' : ''}
            disabled={priceLoading}
          />
          <button
            title="获取最新报价"
            onClick={loadPrice}
            disabled={priceLoading || !order}
            style={{
              padding: '0 8px', height: 36, borderRadius: 8, border: '1.5px solid var(--line)',
              background: 'var(--panel)', cursor: 'pointer', fontSize: 15,
              color: priceLoading ? 'var(--muted)' : 'var(--accent)',
              opacity: !order ? 0.4 : 1,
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

      <Field label="平仓日期">
        <input style={{ width: '100%' }} type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} />
      </Field>
      <Field
        label="实际盈亏金额（已扣手续费及税费的净值）"
        hint="可填入券商显示的实际净盈亏。留空则按价差自动估算。"
      >
        <input
          style={{ width: '100%' }} type="number" step="any"
          value={pnl} onChange={(e) => setPnl(e.target.value)}
          placeholder="盈利为正，亏损为负"
        />
      </Field>

      <ModalActions>
        <Button variant="ghost" onClick={closeModal}>取消</Button>
        <Button variant="green" onClick={handleConfirm}>确认平仓</Button>
      </ModalActions>
    </Modal>
  );
}
