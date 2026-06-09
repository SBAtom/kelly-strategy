import React from 'react';
import { Line } from 'react-chartjs-2';
import { useAccountStore } from '../../store/accountStore';
import { pct } from '../../lib/utils';

const WINDOW = 20;

export function WinRateTrend() {
  const { orders } = useAccountStore();
  const closed = orders
    .filter((o) => o.status === 'closed')
    .slice()
    .sort((x, y) => new Date(x.closeDate!).getTime() - new Date(y.closeDate!).getTime());

  const labels: string[] = [];
  const data: number[] = [];

  for (let i = WINDOW - 1; i < closed.length; i++) {
    const window = closed.slice(i - WINDOW + 1, i + 1);
    const wins = window.filter((o) => (o.pnl ?? 0) > 0).length;
    labels.push(`#${i + 1}`);
    data.push(parseFloat(((wins / WINDOW) * 100).toFixed(1)));
  }

  if (data.length === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--muted)' }}>
        至少需要 {WINDOW} 笔平仓数据
      </div>
    );
  }

  return (
    <Line
      id="winRateTrend"
      data={{
        labels,
        datasets: [
          {
            label: `滚动${WINDOW}笔胜率`,
            data, borderColor: '#4f9dff', backgroundColor: 'rgba(79,157,255,.1)',
            fill: true, tension: 0.3, pointRadius: 0, borderWidth: 2,
          },
          {
            label: '50% 基准',
            data: labels.map(() => 50),
            borderColor: '#f59e0b', borderDash: [4, 4],
            pointRadius: 0, borderWidth: 1,
            fill: false,
          },
        ],
      }}
      options={{
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#7080a0', font: { size: 11 } } },
          tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${pct(c.parsed.y, 1)}` } },
        },
        scales: {
          x: { ticks: { color: '#7080a0', maxTicksLimit: 10 }, grid: { color: '#dce4f0' } },
          y: {
            ticks: { color: '#7080a0', callback: (v) => v + '%' },
            grid: { color: '#dce4f0' }, min: 0, max: 100,
          },
        },
      }}
    />
  );
}
