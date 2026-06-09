import React from 'react';
import type { Order, SortField } from '../../types';
import { useUIStore } from '../../store/uiStore';
import { OrderRow } from './OrderRow';

interface Props {
  orders: Order[];
  onClose: (id: string) => void;
  onDelete: (id: string) => void;
  pendingDeleteId?: string | null;
  currencySymbol?: string;
}

interface ColDef {
  label: string;
  field?: SortField;
}

const COLS: ColDef[] = [
  { label: '标的', field: 'symbol' },
  { label: '状态', field: 'status' },
  { label: '开仓价' },
  { label: '数量' },
  { label: '建仓比例' },
  { label: '平仓价' },
  { label: '实际盈亏', field: 'pnl' },
  { label: '盈亏比例', field: 'pnlPct' },
  { label: '持有天数', field: 'daysHeld' },
  { label: '备注' },
  { label: '' },
];

export function OrderTable({ orders, onClose, onDelete, pendingDeleteId, currencySymbol = '¥' }: Props) {
  const { sortConfig, setSortConfig } = useUIStore();

  const handleSort = (field: SortField) => {
    if (sortConfig.field === field) {
      const next = sortConfig.dir === null ? 'asc' : sortConfig.dir === 'asc' ? 'desc' : null;
      setSortConfig({ field, dir: next });
    } else {
      setSortConfig({ field, dir: 'asc' });
    }
  };

  const sortIcon = (field: SortField) => {
    if (sortConfig.field !== field || !sortConfig.dir) return ' ↕';
    return sortConfig.dir === 'asc' ? ' ↑' : ' ↓';
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table>
        <thead>
          <tr>
            {COLS.map((col, i) => (
              <th
                key={i}
                onClick={col.field ? () => handleSort(col.field!) : undefined}
                style={{ cursor: col.field ? 'pointer' : 'default', userSelect: 'none' }}
              >
                {col.label}{col.field ? sortIcon(col.field) : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <OrderRow
              key={o.id}
              order={o}
              onClose={onClose}
              onDelete={onDelete}
              isPendingDelete={o.id === pendingDeleteId}
              currencySymbol={currencySymbol}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
