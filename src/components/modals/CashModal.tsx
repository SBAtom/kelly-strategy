import React, { useState } from 'react';
import { Modal, ModalActions, Field } from './Modal';
import { Button } from '../ui/Button';
import { useAccountStore } from '../../store/accountStore';
import { useUIStore } from '../../store/uiStore';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { today, fmt, marketSymbol } from '../../lib/utils';

export function CashModal() {
  const { openModal, closeModal, scheduleDelete } = useUIStore();
  const { addCash, deleteCash, cashEntries } = useAccountStore();
  const [tab, setTab] = useState<'add' | 'history'>('add');
  const [type, setType] = useState<'in' | 'out'>('in');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const account = useCurrentAccount();
  const sym = marketSymbol(account?.market);

  const isOpen = openModal === 'cash';

  const handleApply = async () => {
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) { alert('请输入有效金额'); return; }
    await addCash({ type, amount: amt, note, date: today() });
    setAmount(''); setNote('');
    closeModal();
  };

  const handleDelete = (id: string, label: string) => {
    scheduleDelete('cash', id, label, (deleteId) => deleteCash(deleteId));
    closeModal();
  };

  const sorted = [...cashEntries].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Modal isOpen={isOpen} onClose={closeModal} title="入金 / 出金">
      <div style={{ display: 'flex', gap: 0, marginBottom: 14 }}>
        {(['add', 'history'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex: 1, padding: '8px', background: tab === t ? 'var(--accent2)' : 'var(--panel2)',
            color: tab === t ? '#fff' : 'var(--muted)', border: '1px solid var(--line)',
            cursor: 'pointer', fontWeight: 600, fontSize: 13,
            borderRadius: t === 'add' ? '8px 0 0 8px' : '0 8px 8px 0',
          }}>
            {t === 'add' ? '记录入出金' : `历史（${cashEntries.length}）`}
          </button>
        ))}
      </div>

      {tab === 'add' ? (
        <>
          <Field label="类型">
            <select style={{ width: '100%' }} value={type} onChange={(e) => setType(e.target.value as 'in' | 'out')}>
              <option value="in">入金（+）</option>
              <option value="out">出金（−）</option>
            </select>
          </Field>
          <Field label="金额">
            <input style={{ width: '100%' }} type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="金额" />
          </Field>
          <Field label="备注">
            <input style={{ width: '100%' }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="可选" />
          </Field>
          <ModalActions>
            <Button variant="ghost" onClick={closeModal}>取消</Button>
            <Button variant="primary" onClick={handleApply}>确认</Button>
          </ModalActions>
        </>
      ) : (
        <div>
          {sorted.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>暂无入出金记录</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {sorted.map((c) => (
                <div key={c.id} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  background: 'var(--panel2)', borderRadius: 8, padding: '8px 12px',
                }}>
                  <span style={{
                    padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                    background: c.type === 'in' ? '#dcfce7' : '#fee2e2',
                    color: c.type === 'in' ? '#15803d' : '#b91c1c',
                    border: `1px solid ${c.type === 'in' ? '#bbf7d0' : '#fecaca'}`,
                  }}>{c.type === 'in' ? '入金' : '出金'}</span>
                  <span style={{ flex: 1, fontWeight: 700 }}>{sym}{fmt(c.amount, 0)}</span>
                  <span style={{ color: 'var(--muted)', fontSize: 12 }}>{c.date}</span>
                  {c.note && <span style={{ color: 'var(--muted)', fontSize: 12 }}>{c.note}</span>}
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(c.id, `${c.type === 'in' ? '入金' : '出金'} ${fmt(c.amount, 0)}`)}>删除</Button>
                </div>
              ))}
            </div>
          )}
          <ModalActions>
            <Button variant="ghost" onClick={closeModal}>关闭</Button>
          </ModalActions>
        </div>
      )}
    </Modal>
  );
}
