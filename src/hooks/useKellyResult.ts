import { useCurrentAccount } from './useCurrentAccount';
import { useStats } from './useStats';
import { kelly } from '../lib/kelly';

export function useKellyResult() {
  const account = useCurrentAccount();
  const { stats, balance } = useStats();
  const t = account?.theory;

  const theoryRaw = t ? kelly(t.win, t.loss, t.b, t.a) : null;
  const theoryAdj = theoryRaw != null && t ? theoryRaw * (t.risk / 100) : null;

  const dynRaw =
    stats.total > 0 && stats.avgWin > 0 && stats.avgLoss > 0
      ? kelly(stats.winRate, stats.lossRate, stats.avgWin, stats.avgLoss)
      : null;
  const riskPct = t?.risk ?? 50;
  const dynAdj = dynRaw != null ? dynRaw * (riskPct / 100) : null;
  const suggestedAmount = dynAdj != null ? balance * dynAdj : null;

  return { theoryRaw, theoryAdj, dynRaw, dynAdj, suggestedAmount, riskPct };
}
