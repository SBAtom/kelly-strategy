import type { Account, Order } from '../types';
import { kelly } from './kelly';
import { ordersInRange, calcStats, accountBalance } from './stats';
import { fmt, today, esc } from './utils';

function statsFor(orders: Order[], range: '100' | 'year' | 'all', riskPct: number) {
  const list = ordersInRange(orders, range);
  const s = calcStats(list);
  const f = s.total && s.avgWin > 0 && s.avgLoss > 0
    ? kelly(s.winRate, s.lossRate, s.avgWin, s.avgLoss)
    : null;
  const fVal = f ?? 0;
  return { ...s, f: fVal, adjF: fVal * riskPct / 100 };
}

export function buildHTMLReport(account: Account, orders: Order[], cashEntries: { type: 'in' | 'out'; amount: number }[]): string {
  const t = account.theory;
  const bal = accountBalance(account.capital, orders, cashEntries);
  const tf = kelly(t.win, t.loss, t.b, t.a) ?? 0;
  const ranges: ['100' | 'year' | 'all', string][] = [['100', '最近100笔'], ['year', '过去一年'], ['all', '所有历史']];

  const statRows = ranges.map(([r, lbl]) => {
    const s = statsFor(orders, r, t.risk);
    return `<tr><td>${lbl}</td><td>${s.total}</td><td>${s.winRate.toFixed(1)}%</td>
      <td class="pos">+${s.avgWin.toFixed(2)}%</td><td class="neg">−${s.avgLoss.toFixed(2)}%</td>
      <td>${(s.f * 100).toFixed(2)}%</td><td>${(s.adjF * 100).toFixed(2)}%</td>
      <td class="${s.totalPnl >= 0 ? 'pos' : 'neg'}">${s.totalPnl >= 0 ? '+' : ''}${fmt(s.totalPnl, 0)}</td></tr>`;
  }).join('');

  const orderRows = orders
    .slice()
    .sort((x, y) => new Date(y.openDate).getTime() - new Date(x.openDate).getTime())
    .map((o) => {
      if (o.status === 'open') {
        return `<tr><td>${esc(o.symbol)}</td><td>持仓中</td><td>${o.openDate}</td>
          <td>${fmt(o.price, 2)}</td><td>${fmt(o.qty, 0)}</td><td>—</td><td>—</td><td>—</td><td>${esc(o.note || '')}</td></tr>`;
      }
      const win = (o.pnl ?? 0) >= 0;
      return `<tr><td>${esc(o.symbol)}</td><td>${win ? '盈利' : '亏损'}</td><td>${o.openDate}→${o.closeDate}</td>
        <td>${fmt(o.price, 2)}</td><td>${fmt(o.qty, 0)}</td><td>${fmt(o.closePrice, 2)}</td>
        <td class="${win ? 'pos' : 'neg'}">${win ? '+' : ''}${fmt(o.pnl, 0)}</td>
        <td class="${win ? 'pos' : 'neg'}">${win ? '+' : ''}${(o.pnlPct ?? 0).toFixed(2)}%</td>
        <td>${esc(o.note || '')}</td></tr>`;
    }).join('');

  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">
<title>凯利策略报表 - ${esc(account.name)}</title>
<style>
body{font-family:-apple-system,"Microsoft YaHei",sans-serif;color:#1a2230;max-width:900px;margin:30px auto;padding:0 20px}
h1{font-size:22px;border-bottom:3px solid #2563eb;padding-bottom:8px}
h2{font-size:16px;margin-top:26px;color:#2563eb}
table{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}
th,td{border:1px solid #ccd;padding:7px 8px;text-align:right}
th:first-child,td:first-child{text-align:left}
th{background:#eef3fb}
.pos{color:#15803d}.neg{color:#b91c1c}
.cards{display:flex;gap:14px;flex-wrap:wrap;margin-top:12px}
.card{flex:1;min-width:140px;background:#f4f7fc;border:1px solid #dde5f0;border-radius:10px;padding:12px}
.card .k{font-size:12px;color:#667}.card .v{font-size:20px;font-weight:700;margin-top:3px}
.muted{color:#778;font-size:12px}
@media print{body{margin:0}}
</style></head><body>
<h1>📈 凯利公式投资策略报表</h1>
<p class="muted">账户：<b>${esc(account.name)}</b> ｜ 生成日期：${today()} ｜ 启动资金：${fmt(account.capital, 0)}</p>
<div class="cards">
  <div class="card"><div class="k">当前账户余额</div><div class="v">${fmt(bal, 0)}</div></div>
  <div class="card"><div class="k">累计已实现盈亏</div><div class="v ${bal - account.capital >= 0 ? 'pos' : 'neg'}">${bal - account.capital >= 0 ? '+' : ''}${fmt(bal - account.capital, 0)}</div></div>
  <div class="card"><div class="k">交易总笔数</div><div class="v">${orders.length}</div></div>
  <div class="card"><div class="k">凯利风险系数</div><div class="v">${t.risk}%</div></div>
</div>
<h2>理论策略参数</h2>
<table><tr><th>胜率</th><th>败率</th><th>赔率(平均获利率)</th><th>损失率(平均亏损率)</th><th>理论凯利比例</th><th>应用风险系数后</th></tr>
<tr><td>${t.win}%</td><td>${t.loss}%</td><td>${t.b}%</td><td>${t.a}%</td><td>${(tf * 100).toFixed(2)}%</td><td>${(tf * t.risk).toFixed(2)}%</td></tr></table>
<h2>实际绩效（按区间）</h2>
<table><tr><th>区间</th><th>笔数</th><th>胜率</th><th>平均获利率</th><th>平均亏损率</th><th>动态凯利</th><th>应用风险系数</th><th>区间盈亏</th></tr>
${statRows}</table>
<h2>交易明细（共 ${orders.length} 笔）</h2>
<table><tr><th>标的</th><th>状态</th><th>日期</th><th>开仓价</th><th>数量</th><th>平仓价</th><th>实际盈亏</th><th>盈亏比例</th><th>备注</th></tr>
${orderRows || '<tr><td colspan="9">暂无交易</td></tr>'}</table>
<p class="muted" style="margin-top:30px;text-align:center">本报表由「凯利公式投资策略」工具生成，仅作个人记录与资金管理参考，不构成投资建议。</p>
<script>setTimeout(()=>window.print(),400)<\/script>
</body></html>`;
}

export function exportHTMLReport(account: Account, orders: Order[], cashEntries: { type: 'in' | 'out'; amount: number }[]): void {
  const html = buildHTMLReport(account, orders, cashEntries);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `凯利策略报表_${account.name}_${today()}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function printPDFReport(account: Account, orders: Order[], cashEntries: { type: 'in' | 'out'; amount: number }[]): void {
  const html = buildHTMLReport(account, orders, cashEntries);
  const win = window.open('', '_blank');
  if (!win) { alert('请允许弹窗以导出PDF'); return; }
  win.document.write(html);
  win.document.close();
}
