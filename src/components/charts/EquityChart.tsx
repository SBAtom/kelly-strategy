import React from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { useAccountStore } from '../../store/accountStore';
import { useCurrentAccount } from '../../hooks/useCurrentAccount';
import { fmt } from '../../lib/utils';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export function EquityChart() {
  const { orders } = useAccountStore();
  const account = useCurrentAccount();

  const closed = orders
    .filter((o) => o.status === 'closed')
    .slice()
    .sort((x, y) => new Date(x.closeDate!).getTime() - new Date(y.closeDate!).getTime());

  let bal = account?.capital ?? 0;
  const labels = ['起始'];
  const data = [bal];
  closed.forEach((o) => {
    bal += o.pnl ?? 0;
    labels.push(o.closeDate ?? '');
    data.push(Math.round(bal));
  });

  return (
    <Line
      id="equityChart"
      data={{
        labels,
        datasets: [{
          data, borderColor: '#4f9dff', backgroundColor: 'rgba(79,157,255,.12)',
          fill: true, tension: 0.25,
          pointRadius: closed.length > 30 ? 0 : 3, borderWidth: 2,
        }],
      }}
      options={{
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => '余额 ' + fmt(c.parsed.y, 0) } },
        },
        scales: {
          x: { ticks: { color: '#7080a0', maxTicksLimit: 8 }, grid: { color: '#dce4f0' } },
          y: { ticks: { color: '#7080a0', callback: (v) => fmt(v as number, 0) }, grid: { color: '#dce4f0' } },
        },
      }}
    />
  );
}
