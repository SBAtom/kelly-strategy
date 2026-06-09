import React, { useEffect } from 'react';
import { useAccountStore } from './store/accountStore';
import { useUIStore } from './store/uiStore';
import { AppHeader } from './components/layout/AppHeader';
import { UndoToast } from './components/layout/UndoToast';
import { Dashboard } from './components/dashboard/Dashboard';
import { ChartsSection } from './components/charts/ChartsSection';
import { OrdersSection } from './components/orders/OrdersSection';
import { AccountModal } from './components/modals/AccountModal';
import { AccountEditModal } from './components/modals/AccountEditModal';
import { CashModal } from './components/modals/CashModal';
import { OrderModal } from './components/modals/OrderModal';
import { CloseOrderModal } from './components/modals/CloseOrderModal';
import { ImportModal } from './components/modals/ImportModal';

export default function App() {
  const { loadAll, isLoading, accounts } = useAccountStore();
  const { setModal } = useUIStore();

  useEffect(() => { loadAll(); }, []);

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--muted)' }}>
        加载中...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 16 }}>
      <AppHeader />

      {accounts.length === 0 ? (
        /* 零账户空状态 */
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: 360, gap: 16, color: 'var(--muted)',
        }}>
          <div style={{ fontSize: 48 }}>📭</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--txt)' }}>还没有投资账户</div>
          <div style={{ fontSize: 13 }}>新建一个账户，开始记录你的交易策略</div>
          <button
            onClick={() => setModal('account')}
            style={{
              marginTop: 8, padding: '10px 24px', borderRadius: 10, border: 'none',
              background: 'var(--accent2)', color: '#fff', fontWeight: 700, fontSize: 14,
              cursor: 'pointer', boxShadow: '0 1px 3px rgba(29,78,216,0.25)',
            }}
          >
            ＋ 新建账户
          </button>
        </div>
      ) : (
        <>
          <Dashboard />
          <ChartsSection />
          <OrdersSection />
        </>
      )}

      <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', padding: '14px 0', lineHeight: 1.6 }}>
        本工具仅用于个人投资记录与资金管理参考，所有计算基于你输入的历史数据。<br />
        凯利公式为数学最优增长模型，不预测市场，不构成投资建议。市场有风险，决策需谨慎。
      </div>

      <AccountModal />
      <AccountEditModal />
      <CashModal />
      <OrderModal />
      <CloseOrderModal />
      <ImportModal />
      <UndoToast />
    </div>
  );
}
