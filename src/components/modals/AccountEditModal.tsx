import React, { useState, useEffect } from 'react';
import { Modal, ModalActions, Field } from './Modal';
import { Button } from '../ui/Button';
import { useAccountStore } from '../../store/accountStore';
import { useUIStore } from '../../store/uiStore';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { MARKETS } from '../../lib/utils';

export function AccountEditModal() {
  const { openModal, closeModal } = useUIStore();
  const { updateAccount } = useAccountStore();
  const account = useCurrentAccount();
  const [name, setName] = useState('');
  const [capital, setCapital] = useState('');
  const [market, setMarket] = useState('CN');

  const isOpen = openModal === 'accountEdit';

  useEffect(() => {
    if (isOpen && account) {
      setName(account.name);
      setCapital(String(account.capital));
      setMarket(account.market ?? 'CN');
    }
  }, [isOpen, account]);

  const handleSave = async () => {
    if (!name.trim()) { alert('请输入账户名称'); return; }
    const cap = parseFloat(capital);
    if (isNaN(cap) || cap <= 0) { alert('请输入有效启动资金'); return; }
    if (!account) return;
    await updateAccount(account.id, { name: name.trim(), capital: cap, market });
    closeModal();
  };

  return (
    <Modal isOpen={isOpen} onClose={closeModal} title="编辑账户">
      <Field label="账户名称">
        <input style={{ width: '100%' }} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="市场 / 货币">
        <select style={{ width: '100%' }} value={market} onChange={(e) => setMarket(e.target.value)}>
          {Object.entries(MARKETS).map(([code, m]) => (
            <option key={code} value={code}>{m.label}（{m.symbol} {m.currency}）</option>
          ))}
        </select>
      </Field>
      <Field label="启动资金" hint="修改启动资金将影响余额计算起点，不影响历史盈亏记录。">
        <input style={{ width: '100%' }} type="number" value={capital} onChange={(e) => setCapital(e.target.value)} />
      </Field>
      <ModalActions>
        <Button variant="ghost" onClick={closeModal}>取消</Button>
        <Button variant="primary" onClick={handleSave}>保存</Button>
      </ModalActions>
    </Modal>
  );
}
