import { useAccountStore } from '../store/accountStore';
import { useUIStore } from '../store/uiStore';
import { useCurrentAccount } from './useCurrentAccount';
import { ordersInRange, calcStats, accountBalance } from '../lib/stats';

export function useStats() {
  const account = useCurrentAccount();
  const { orders, cashEntries } = useAccountStore();
  const { activeRange } = useUIStore();

  const rangeOrders = ordersInRange(orders, activeRange);
  const stats = calcStats(rangeOrders);
  const balance = account ? accountBalance(account.capital, orders, cashEntries) : 0;

  return { stats, balance, rangeOrders };
}
