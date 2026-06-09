import { create } from 'zustand';
import type { Account, Order, CashEntry, Theory } from '../types';
import { ops } from '../db/operations';
import { uid, today } from '../lib/utils';

function defaultTheory(): Theory {
  return { win: 55, loss: 45, b: 20, a: 10, risk: 50 };
}

function newAccount(name: string, capital: number, market = 'CN'): Account {
  return { id: uid(), name, capital, market, theory: defaultTheory(), createdAt: today() };
}

interface AccountStore {
  accounts: Account[];
  orders: Order[];       // all orders for current account
  cashEntries: CashEntry[];
  currentId: string | null;
  isLoading: boolean;

  loadAll: () => Promise<void>;
  switchAccount: (id: string) => Promise<void>;
  createAccount: (name: string, capital: number, market?: string) => Promise<void>;
  updateAccount: (id: string, patch: { name?: string; capital?: number; market?: string }) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  updateTheory: (theory: Theory) => Promise<void>;

  addOrder: (o: Omit<Order, 'id' | 'accountId'>) => Promise<void>;
  closeOrder: (id: string, closeData: { closePrice: number; closeDate: string; pnl: number }) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  importOrders: (orders: Omit<Order, 'id' | 'accountId'>[]) => Promise<void>;

  addCash: (entry: Omit<CashEntry, 'id' | 'accountId'>) => Promise<void>;
  deleteCash: (id: string) => Promise<void>;
}

export const useAccountStore = create<AccountStore>((set, get) => ({
  accounts: [],
  orders: [],
  cashEntries: [],
  currentId: null,
  isLoading: true,

  loadAll: async () => {
    if (!get().isLoading) return; // prevent double-init
    await migrateFromLocalStorage();
    let accounts = await ops.getAllAccounts();
    if (accounts.length === 0) {
      // 无账户时创建带 isDefault 标记的占位账户
      const a: Account = { ...newAccount('我的投资账户', 1000000), isDefault: true };
      await ops.putAccount(a);
      accounts = [a];
    } else if (accounts.length > 1) {
      // 存量清理：若有多个账户，删除空的占位账户
      // 支持两种情况：isDefault 标记（新版）或旧版同名空账户（迁移兼容）
      const placeholder = accounts.find((a) => a.isDefault === true);
      const legacyPlaceholder = !placeholder
        ? accounts.find((a) => a.name === '我的投资账户' && !a.isDefault)
        : null;
      const toDelete = placeholder ?? legacyPlaceholder ?? null;
      if (toDelete) {
        const hasOrders = (await ops.getOrdersByAccount(toDelete.id)).length > 0;
        const hasCash = (await ops.getCashByAccount(toDelete.id)).length > 0;
        if (!hasOrders && !hasCash) {
          await ops.deleteAccountAndRelated(toDelete.id);
          accounts = accounts.filter((a) => a.id !== toDelete.id);
        }
      }
    }
    const currentId = get().currentId ?? accounts[0].id;
    const orders = await ops.getOrdersByAccount(currentId);
    const cashEntries = await ops.getCashByAccount(currentId);
    set({ accounts, orders, cashEntries, currentId, isLoading: false });
  },

  switchAccount: async (id) => {
    const orders = await ops.getOrdersByAccount(id);
    const cashEntries = await ops.getCashByAccount(id);
    set({ currentId: id, orders, cashEntries });
  },

  createAccount: async (name, capital, market = 'CN') => {
    // 在建立新账户前，移除空的占位账户（isDefault 或同名旧版）
    const before = get().accounts;
    const placeholder = before.find((a) => a.isDefault === true)
      ?? (before.length === 1 && before[0].name === '我的投资账户' ? before[0] : null);
    if (placeholder) {
      const hasOrders = (await ops.getOrdersByAccount(placeholder.id)).length > 0;
      const hasCash = (await ops.getCashByAccount(placeholder.id)).length > 0;
      if (!hasOrders && !hasCash) {
        await ops.deleteAccountAndRelated(placeholder.id);
      }
    }
    const a = newAccount(name, capital, market);
    await ops.putAccount(a);
    const accounts = await ops.getAllAccounts();
    const orders = await ops.getOrdersByAccount(a.id);
    const cashEntries = await ops.getCashByAccount(a.id);
    set({ accounts, currentId: a.id, orders, cashEntries });
  },

  updateAccount: async (id, patch) => {
    const accounts = get().accounts;
    const account = accounts.find((a) => a.id === id);
    if (!account) return;
    const updated = { ...account, ...patch };
    await ops.putAccount(updated);
    set({ accounts: accounts.map((a) => (a.id === id ? updated : a)) });
  },

  deleteAccount: async (id) => {
    await ops.deleteAccountAndRelated(id);
    const accounts = await ops.getAllAccounts();
    const newCurrent = accounts[0]?.id ?? null;
    if (!newCurrent) { set({ accounts, currentId: null, orders: [], cashEntries: [] }); return; }
    const orders = await ops.getOrdersByAccount(newCurrent);
    const cashEntries = await ops.getCashByAccount(newCurrent);
    set({ accounts, currentId: newCurrent, orders, cashEntries });
  },

  updateTheory: async (theory) => {
    const { accounts, currentId } = get();
    const account = accounts.find((a) => a.id === currentId);
    if (!account) return;
    const updated = { ...account, theory };
    await ops.putAccount(updated);
    set({ accounts: accounts.map((a) => (a.id === currentId ? updated : a)) });
  },

  addOrder: async (o) => {
    const { currentId } = get();
    if (!currentId) return;
    const order: Order = { ...o, id: uid(), accountId: currentId };
    await ops.putOrder(order);
    set((s) => ({ orders: [...s.orders, order] }));
  },

  closeOrder: async (id, closeData) => {
    const order = get().orders.find((o) => o.id === id);
    if (!order) return;
    const cost = order.price * order.qty;
    const updated: Order = {
      ...order,
      status: 'closed',
      closePrice: closeData.closePrice,
      closeDate: closeData.closeDate,
      pnl: closeData.pnl,
      pnlPct: cost ? (closeData.pnl / cost) * 100 : 0,
    };
    await ops.putOrder(updated);
    set((s) => ({ orders: s.orders.map((o) => (o.id === id ? updated : o)) }));
  },

  deleteOrder: async (id) => {
    await ops.deleteOrder(id);
    set((s) => ({ orders: s.orders.filter((o) => o.id !== id) }));
  },

  importOrders: async (incoming) => {
    const { currentId } = get();
    if (!currentId) return;
    const newOrders: Order[] = incoming.map((o) => ({ ...o, id: uid(), accountId: currentId }));
    await Promise.all(newOrders.map(ops.putOrder));
    set((s) => ({ orders: [...s.orders, ...newOrders] }));
  },

  addCash: async (entry) => {
    const { currentId } = get();
    if (!currentId) return;
    const ce: CashEntry = { ...entry, id: uid(), accountId: currentId };
    await ops.putCashEntry(ce);
    set((s) => ({ cashEntries: [...s.cashEntries, ce] }));
  },

  deleteCash: async (id) => {
    await ops.deleteCashEntry(id);
    set((s) => ({ cashEntries: s.cashEntries.filter((c) => c.id !== id) }));
  },
}));

// One-time migration from localStorage (kelly_app_v1)
async function migrateFromLocalStorage() {
  try {
    const existing = await ops.getAllAccounts();
    if (existing.length > 0) return;
    const raw = localStorage.getItem('kelly_app_v1');
    if (!raw) return;
    const data = JSON.parse(raw) as { accounts: { id: string; name: string; capital: number; theory: Theory; orders: Omit<Order, 'accountId'>[]; cash: { type: 'in' | 'out'; amount: number; note: string; date: string }[] }[] };
    for (const a of data.accounts || []) {
      // 旧数据没有 market 字段，默认 'CN'（A股）
      await ops.putAccount({ id: a.id, name: a.name, capital: a.capital, market: (a as { market?: string }).market ?? 'CN', theory: a.theory, createdAt: today() });
      for (const o of a.orders || []) {
        await ops.putOrder({ ...o, accountId: a.id });
      }
      for (const c of a.cash || []) {
        await ops.putCashEntry({ id: uid(), accountId: a.id, ...c });
      }
    }
    localStorage.removeItem('kelly_app_v1');
  } catch { /* silent fail */ }
}
