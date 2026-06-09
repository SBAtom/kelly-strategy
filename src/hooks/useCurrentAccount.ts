import { useAccountStore } from '../store/accountStore';

export function useCurrentAccount() {
  const { accounts, currentId } = useAccountStore();
  return accounts.find((a) => a.id === currentId) ?? null;
}
