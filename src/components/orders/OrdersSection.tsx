import { useRef, useCallback } from 'react';
import { useAccountStore } from '../../store/accountStore';
import { useUIStore } from '../../store/uiStore';
import { SegmentControl } from '../ui/SegmentControl';
import { Button } from '../ui/Button';
import { OrderTable } from './OrderTable';
import { sortOrders } from '../../lib/stats';
import { exportCSV } from '../../lib/csv';
import { exportHTMLReport, printPDFReport } from '../../lib/exportReport';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { marketSymbol } from '../../lib/utils';

const FILTER_OPTIONS = [
  { value: 'all' as const, label: '全部' },
  { value: 'open' as const, label: '持仓中' },
  { value: 'closed' as const, label: '已平仓' },
];

export function OrdersSection() {
  const { orders, cashEntries, deleteOrder } = useAccountStore();
  const { activeFilter, setFilter, searchQuery, setSearchQuery, sortConfig, setModal, scheduleDelete, pendingUndo } = useUIStore();
  const account = useCurrentAccount();
  const sym = marketSymbol(account?.market);
  const searchRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const handleSearch = useCallback((val: string) => {
    clearTimeout(searchRef.current);
    searchRef.current = setTimeout(() => setSearchQuery(val), 300);
  }, [setSearchQuery]);

  // Filter
  let filtered = orders.slice().sort((x, y) => new Date(y.openDate).getTime() - new Date(x.openDate).getTime());
  if (activeFilter === 'open') filtered = filtered.filter((o) => o.status === 'open');
  if (activeFilter === 'closed') filtered = filtered.filter((o) => o.status === 'closed');
  if (searchQuery) filtered = filtered.filter((o) => o.symbol.toLowerCase().includes(searchQuery.toLowerCase()));
  if (sortConfig.dir) filtered = sortOrders(filtered, sortConfig);

  const openCount = orders.filter((o) => o.status === 'open').length;
  const closedCount = orders.filter((o) => o.status === 'closed').length;

  const handleClose = (id: string) => setModal('closeOrder', id);
  const handleDelete = (id: string) => {
    const o = orders.find((x) => x.id === id);
    if (!o) return;
    scheduleDelete('order', id, o.symbol, (deleteId) => deleteOrder(deleteId));
  };

  const handleExportCSV = () => {
    if (!account) return;
    exportCSV(orders, account.name);
  };

  const handleExportHTML = () => {
    if (!account) return;
    exportHTMLReport(account, orders, cashEntries);
  };

  const handleExportPDF = () => {
    if (!account) return;
    printPDFReport(account, orders, cashEntries);
  };

  return (
    <div style={{
      background: 'var(--panel)', border: '1px solid var(--line)',
      borderRadius: 'var(--radius)', padding: 16, marginBottom: 16, boxShadow: 'var(--shadow)',
    }}>
      <h2 style={{ fontSize: 15, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>🧾 交易订单追踪</h2>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <Button variant="primary" size="sm" onClick={() => setModal('order')}>＋ 新增订单</Button>
        <Button variant="ghost" size="sm" onClick={() => setModal('import')}>⬆ 批量导入</Button>
        <Button variant="ghost" size="sm" onClick={handleExportCSV}>⬇ 导出CSV</Button>
        <Button variant="ghost" size="sm" onClick={handleExportHTML}>📄 导出报表</Button>
        <Button variant="ghost" size="sm" onClick={handleExportPDF}>🖨 导出PDF</Button>
        <SegmentControl options={FILTER_OPTIONS} value={activeFilter} onChange={setFilter} />
        <span style={{
          fontSize: 11, color: 'var(--muted)', background: 'var(--panel2)',
          padding: '2px 7px', borderRadius: 6,
        }}>
          {orders.length} 笔（持仓 {openCount} · 已平 {closedCount}）
        </span>
      </div>

      {/* Search */}
      <div style={{ marginBottom: 12 }}>
        <input
          style={{ width: '100%', maxWidth: 260 }}
          placeholder="搜索标的名称..."
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--muted)', padding: 30, fontSize: 13 }}>
          {orders.length === 0 ? '尚无订单，点击「新增订单」开始记录交易。' : '没有符合条件的订单。'}
        </div>
      ) : (
        <OrderTable
          orders={filtered}
          onClose={handleClose}
          onDelete={handleDelete}
          pendingDeleteId={pendingUndo?.type === 'order' ? pendingUndo.id : null}
          currencySymbol={sym}
        />
      )}
    </div>
  );
}
