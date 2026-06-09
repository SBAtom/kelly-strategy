import { db } from './db';
import type { Account, Order, CashEntry } from '../types';

export const ops = {
  getAllAccounts: () => db.accounts.toArray(),
  getOrdersByAccount: (accountId: string) => db.orders.where('accountId').equals(accountId).toArray(),
  getCashByAccount: (accountId: string) => db.cashEntries.where('accountId').equals(accountId).toArray(),

  putAccount: (account: Account) => db.accounts.put(account),
  putOrder: (order: Order) => db.orders.put(order),
  putCashEntry: (entry: CashEntry) => db.cashEntries.put(entry),

  deleteOrder: (id: string) => db.orders.delete(id),
  deleteCashEntry: (id: string) => db.cashEntries.delete(id),

  deleteAccountAndRelated: async (id: string) => {
    await db.transaction('rw', db.accounts, db.orders, db.cashEntries, async () => {
      await db.accounts.delete(id);
      await db.orders.where('accountId').equals(id).delete();
      await db.cashEntries.where('accountId').equals(id).delete();
    });
  },
};
