import Dexie from 'dexie';
import type { Table } from 'dexie';
import type { Account, Order, CashEntry } from '../types';

type DBAccount = Account;
type DBOrder = Order;
type DBCashEntry = CashEntry;

export class KellyDB extends Dexie {
  accounts!: Table<DBAccount>;
  orders!: Table<DBOrder>;
  cashEntries!: Table<DBCashEntry>;

  constructor() {
    super('KellyStrategyDB');
    this.version(1).stores({
      accounts: 'id, name',
      orders: 'id, accountId, status, closeDate, openDate',
      cashEntries: 'id, accountId, date',
    });
  }
}

export const db = new KellyDB();
