import React from 'react';
import { useAccountStore } from '../../store/accountStore';
import { useUIStore } from '../../store/uiStore';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { Button } from '../ui/Button';

export function AppHeader() {
  const { accounts, switchAccount, deleteAccount } = useAccountStore();
  const { setModal } = useUIStore();
  const account = useCurrentAccount();

  const handleDelete = async () => {
    if (!account) return;
    if (!confirm(`确认删除账户「${account.name}」及其全部交易记录？此操作不可撤销。`)) return;
    await deleteAccount(account.id);
  };

  return (
    <header style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      flexWrap: 'wrap', gap: 12, marginBottom: 16,
    }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          background: 'linear-gradient(135deg,#4f9dff,#2563eb)',
          width: 32, height: 32, borderRadius: 8,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
        }}>📈</span>
        凯利公式投资策略
      </h1>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {/* 有账户才显示选择器和账户相关按钮 */}
        {accounts.length > 0 && (
          <select
            value={account?.id ?? ''}
            onChange={(e) => switchAccount(e.target.value)}
            style={{ minWidth: 160 }}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        )}
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="ghost" size="sm" onClick={() => setModal('account')}>＋ 新建账户</Button>
          {accounts.length > 0 && <>
            <Button variant="ghost" size="sm" onClick={() => setModal('accountEdit')}>编辑</Button>
            <Button variant="ghost" size="sm" onClick={() => setModal('cash')}>入金/出金</Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>删除</Button>
          </>}
        </div>
      </div>
    </header>
  );
}
