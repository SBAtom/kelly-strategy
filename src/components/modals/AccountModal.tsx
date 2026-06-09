import React, { useState } from 'react';
import { Modal, ModalActions, Field } from './Modal';
import { Button } from '../ui/Button';
import { useAccountStore } from '../../store/accountStore';
import { useUIStore } from '../../store/uiStore';
import { MARKETS } from '../../lib/utils';

export function AccountModal() {
  const { openModal, closeModal } = useUIStore();
  const { createAccount } = useAccountStore();
  const [name, setName] = useState('');
  const [capital, setCapital] = useState('');
  const [market, setMarket] = useState('CN');

  const isOpen = openModal === 'account';

  const handleCreate = async () => {
    if (!name.trim()) { alert('请输入账户名称'); return; }
    const cap = parseFloat(capital);
    if (isNaN(cap) || cap <= 0) { alert('请输入有效启动资金'); return; }
    await createAccount(name.trim(), cap, market);
    setName(''); setCapital(''); setMarket('CN');
    closeModal();
  };

  return (
    <Modal isOpen={isOpen} onClose={closeModal} title="新建账户">
      <Field label="账户名称">
        <input style={{ width: '100%' }} value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：美股成长股策略" />
      </Field>
      <Field label="市场 / 货币">
        <select style={{ width: '100%' }} value={market} onChange={(e) => setMarket(e.target.value)}>
          {Object.entries(MARKETS).map(([code, m]) => (
            <option key={code} value={code}>{m.label}（{m.symbol} {m.currency}）</option>
          ))}
        </select>
      </Field>
      <Field label="启动资金">
        <input style={{ width: '100%' }} type="number" value={capital} onChange={(e) => setCapital(e.target.value)} placeholder="例如：1000000" />
      </Field>
      <ModalActions>
        <Button variant="ghost" onClick={closeModal}>取消</Button>
        <Button variant="primary" onClick={handleCreate}>建立</Button>
      </ModalActions>
    </Modal>
  );
}
